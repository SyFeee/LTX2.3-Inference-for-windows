import gc
import logging
import os
import threading
import time
import traceback
from pathlib import Path
from typing import Optional

from . import iclora_runtime
from .jobs import Job, manager
from .settings import load as load_settings, validate

log = logging.getLogger(__name__)

_pipeline: Optional[iclora_runtime.ICLoraPipeline] = None
_pipeline_boot_key: Optional[tuple] = None
_pipeline_lock = threading.Lock()  # serializes both boot and render — one GPU = one job at a time


def _is_oom(exc: BaseException) -> bool:
    """Recognise CUDA / generic OOM across torch versions."""
    try:
        import torch  # type: ignore
        oom_cls = getattr(torch.cuda, "OutOfMemoryError", None)
        if oom_cls is not None and isinstance(exc, oom_cls):
            return True
    except Exception:
        pass
    if isinstance(exc, MemoryError):
        return True
    msg = str(exc).lower()
    return ("out of memory" in msg) or ("cuda oom" in msg) or ("cuda error: out of memory" in msg)


def _free_cuda():
    """Drop Python-side refs, release CUDA cached blocks. Safe to call repeatedly."""
    gc.collect()
    try:
        import torch  # type: ignore
        if torch.cuda.is_available():
            torch.cuda.empty_cache()
            try:
                torch.cuda.synchronize()
            except Exception:
                pass
            try:
                torch.cuda.ipc_collect()
            except Exception:
                pass
    except Exception:
        pass


def _reset_pipeline():
    """Tear down the cached pipeline so the next render rebuilds from scratch.
    Required after OOM — held activations / partial state can keep VRAM pinned."""
    global _pipeline, _pipeline_boot_key
    _pipeline = None
    _pipeline_boot_key = None
    _free_cuda()


def _boot_key(s: dict) -> tuple:
    return (
        s.get("checkpoint_path", ""),
        s.get("upsampler_path", ""),
        s.get("gemma_root", ""),
        s.get("lora_root", "") if s.get("use_production_loras") else "",
        s.get("device", ""),
        s.get("offload_mode", "none"),
    )


def _ensure_pipeline(settings: dict) -> iclora_runtime.ICLoraPipeline:
    global _pipeline, _pipeline_boot_key
    key = _boot_key(settings)
    if _pipeline is not None and _pipeline_boot_key == key:
        return _pipeline

    loras: list[iclora_runtime.LoraConfig] = []
    if settings.get("use_production_loras") and settings.get("lora_root"):
        loras = iclora_runtime.production_lora_stack(settings["lora_root"])

    _pipeline = iclora_runtime.ICLoraPipeline.boot(
        distilled_checkpoint=settings["checkpoint_path"],
        spatial_upsampler=settings["upsampler_path"],
        gemma_root=settings["gemma_root"],
        loras=loras,
        device=settings.get("device", "cuda:0"),
        offload_mode=settings.get("offload_mode", "none"),
        ltx2_dir=settings.get("ltx2_dir"),
    )
    _pipeline_boot_key = key
    return _pipeline


def _build_request(job: Job, settings: dict) -> iclora_runtime.ShotRequest:
    p = job.params
    output_dir = Path(settings["output_dir"])
    output_dir.mkdir(parents=True, exist_ok=True)
    output_path = output_dir / f"{job.id}.mp4"

    ref_images = [
        iclora_runtime.RefImage(
            path=r["path"],
            frame_idx=int(r.get("frame_idx", 0)),
            strength=float(r.get("strength", 1.0)),
            crf=int(r.get("crf", 33)),
        )
        for r in (p.get("ref_images") or [])
    ]
    ref_videos = [
        iclora_runtime.RefVideo(path=r["path"], strength=float(r.get("strength", 0.7)))
        for r in (p.get("ref_videos") or [])
    ]

    extra_loras = [
        iclora_runtime.LoraConfig(path=l["path"], strength=float(l.get("strength", 1.0)))
        for l in (p.get("loras") or [])
        if l.get("path") and float(l.get("strength", 1.0)) != 0
    ]
    # extra_loras are per-shot; the boot-time stack stays the same.
    # Hot-swapping the boot LoRA stack would force a pipeline rebuild.
    if extra_loras:
        log.warning(
            "Per-shot LoRAs requested but the pipeline LoRA stack is fixed at boot. "
            "Add LoRAs to the boot stack (lora_root + use_production_loras) for now. "
            "Ignoring %d per-shot LoRA(s) for this render.",
            len(extra_loras),
        )

    return iclora_runtime.ShotRequest(
        prompt=p["prompt"],
        output_path=str(output_path),
        ref_images=ref_images,
        ref_videos=ref_videos,
        duration_seconds=float(p.get("duration_seconds", 5.0)),
        trim_head_seconds=float(p.get("trim_head_seconds", 0.0)),
        width=int(p.get("width", 1280)),
        height=int(p.get("height", 704)),
        fps=float(p.get("fps", 24.0)),
        seed=int(p.get("seed", 42)),
        motion_intensity=p.get("motion_intensity", "medium"),
        skip_stage_2=bool(p.get("skip_stage_2", False)),
    )


class _LogTailHandler(logging.Handler):
    def __init__(self, job: Job):
        super().__init__(level=logging.INFO)
        self.job = job
        self.setFormatter(logging.Formatter("%(asctime)s %(name)s %(message)s", "%H:%M:%S"))

    def emit(self, record):
        try:
            self.job.log.append(self.format(record))
        except Exception:
            pass


def _run(job: Job):
    job.status = "running"
    job.started_at = time.time()

    settings = load_settings()
    problems = validate(settings)
    if problems:
        job.status = "error"
        job.error = "; ".join(p["code"] + ":" + p["field"] for p in problems)
        job.finished_at = time.time()
        return

    handler = _LogTailHandler(job)
    root_logger = logging.getLogger()
    root_logger.addHandler(handler)
    try:
        with _pipeline_lock:
            try:
                pipe = _ensure_pipeline(settings)
            except Exception as e:
                job.status = "error"
                if _is_oom(e):
                    job.error = f"CUDA out of memory while booting pipeline: {e}"
                    job.log.append(
                        "OOM during pipeline boot. The configured LoRA stack + checkpoint + "
                        "upsampler exceed available VRAM. Try a higher offload_mode "
                        "(partial / full) or remove LoRAs from the boot stack."
                    )
                    _reset_pipeline()
                else:
                    job.error = f"Pipeline boot failed: {e}"
                job.log.append("BOOT TRACEBACK:\n" + traceback.format_exc())
                job.finished_at = time.time()
                return

            try:
                req = _build_request(job, settings)
                job.log.append(f"ShotRequest: prompt={req.prompt[:60]!r} "
                               f"duration={req.duration_seconds}s trim={req.trim_head_seconds}s "
                               f"motion={req.motion_intensity} fps={req.fps} "
                               f"ref_images={len(req.ref_images)} ref_videos={len(req.ref_videos)}")
                result = pipe.render(req)
                if job.status == "cancelled":
                    return
                job.status = "done"
                job.output_path = result.output_path
                job.log.append(f"done in {result.elapsed_seconds:.1f}s, {result.num_frames} frames")
            except Exception as e:
                job.status = "error"
                if _is_oom(e):
                    job.error = f"CUDA out of memory: {e}"
                    job.log.append(
                        "OOM detected — destroying pipeline to free VRAM. "
                        "Server stays up; next render will rebuild the pipeline (~30s). "
                        "To avoid recurrence: raise offload_mode (partial / full), "
                        "enable Skip Stage 2, lower width / height, or shorten duration."
                    )
                    _reset_pipeline()
                else:
                    job.error = str(e)
                job.log.append("RENDER TRACEBACK:\n" + traceback.format_exc())
    finally:
        root_logger.removeHandler(handler)
        job.finished_at = time.time()


def submit(params: dict) -> Job:
    job = manager.create(params)
    threading.Thread(target=_run, args=(job,), daemon=True).start()
    return job
