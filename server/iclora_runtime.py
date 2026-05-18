"""In-process wrapper around LTX-2's ICLoraPipeline.

Mirrors the ShotRequest / ICLoraPipeline.boot / production_lora_stack API that
production scripts (e.g. sumeng_iclora) use, so the same call shape works here.
"""

from __future__ import annotations

import json
import logging
import os
import sys
import time
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any, Callable, Optional

log = logging.getLogger(__name__)


@dataclass
class LoraConfig:
    path: str
    strength: float = 1.0


@dataclass
class RefImage:
    path: str
    frame_idx: int = 0
    strength: float = 1.0
    crf: int = 33


@dataclass
class RefVideo:
    path: str
    strength: float = 0.7


@dataclass
class ShotRequest:
    prompt: str
    output_path: str
    ref_images: list[RefImage] = field(default_factory=list)
    ref_videos: list[RefVideo] = field(default_factory=list)
    duration_seconds: float = 5.0
    trim_head_seconds: float = 0.0
    width: int = 1280
    height: int = 704
    fps: float = 24.0
    seed: int = 42
    motion_intensity: str = "medium"
    skip_stage_2: bool = False
    conditioning_attention_strength: float = 1.0


@dataclass
class RenderResult:
    output_path: str
    elapsed_seconds: float
    num_frames: int


# ---------------------------------------------------------------------------
# Hooks — override these from your domain code if you have proprietary tuning.
# ---------------------------------------------------------------------------

MotionHook = Callable[[ShotRequest, dict], dict]


def default_motion_hook(req: ShotRequest, raw_kwargs: dict) -> dict:
    """No-op translator. Replace with your production logic to map
    motion_intensity → sigma adjustments, prompt prefix, etc."""
    return raw_kwargs


MOTION_HOOK: MotionHook = default_motion_hook


# ---------------------------------------------------------------------------
# LTX-2 import bootstrap
# ---------------------------------------------------------------------------

def _add_ltx2_to_path(ltx2_dir: str) -> None:
    root = Path(ltx2_dir).resolve()
    candidates = [
        root / "packages" / "ltx-pipelines" / "src",
        root / "packages" / "ltx-core" / "src",
    ]
    for p in candidates:
        if p.is_dir() and str(p) not in sys.path:
            sys.path.insert(0, str(p))


# ---------------------------------------------------------------------------
# LoRA stack
# ---------------------------------------------------------------------------

def production_lora_stack(lora_root: str) -> list[LoraConfig]:
    """Build a LoRA stack from a directory.

    If `lora_root/lora-stack.json` exists, use it as a manifest:
        [{"path": "rel/or/abs.safetensors", "strength": 1.0}, ...]
    Otherwise, return every *.safetensors under the directory at strength 1.0.
    """
    root = Path(lora_root)
    if not root.exists():
        return []

    manifest = root / "lora-stack.json"
    if manifest.exists():
        entries = json.loads(manifest.read_text(encoding="utf-8"))
        result = []
        for entry in entries:
            p = Path(entry["path"])
            if not p.is_absolute():
                p = root / p
            result.append(LoraConfig(path=str(p), strength=float(entry.get("strength", 1.0))))
        return result

    return [LoraConfig(path=str(p), strength=1.0) for p in sorted(root.rglob("*.safetensors"))]


# ---------------------------------------------------------------------------
# Trim helper (PyAV)
# ---------------------------------------------------------------------------

def trim_video_head(src: str, dst: str, drop_frames: int, fps: float) -> int:
    import av

    in_container = av.open(src)
    in_stream = in_container.streams.video[0]
    width = in_stream.codec_context.width
    height = in_stream.codec_context.height

    frames = list(in_container.decode(video=0))
    in_container.close()
    kept = frames[drop_frames:]

    out_container = av.open(dst, mode="w")
    out_stream = out_container.add_stream("h264", rate=int(round(fps)))
    out_stream.width = width
    out_stream.height = height
    out_stream.pix_fmt = "yuv420p"
    try:
        for f in kept:
            arr = f.to_ndarray(format="rgb24")
            new_frame = av.VideoFrame.from_ndarray(arr, format="rgb24")
            for packet in out_stream.encode(new_frame):
                out_container.mux(packet)
        for packet in out_stream.encode():
            out_container.mux(packet)
    finally:
        out_container.close()

    return len(kept)


# ---------------------------------------------------------------------------
# Pipeline wrapper
# ---------------------------------------------------------------------------

class ICLoraPipeline:
    """Thin wrapper around ltx_pipelines.ic_lora.ICLoraPipeline.

    Use .boot(...) to construct (matches the sumeng_iclora API).
    Call .render(req) once per shot.
    """

    def __init__(self, raw_pipeline: Any, fps_default: float = 24.0) -> None:
        self._raw = raw_pipeline
        self.fps_default = fps_default

    @classmethod
    def boot(
        cls,
        *,
        distilled_checkpoint: str,
        spatial_upsampler: str,
        gemma_root: str,
        loras: list[LoraConfig],
        device: str = "cuda:0",
        offload_mode: str = "none",
        ltx2_dir: Optional[str] = None,
    ) -> "ICLoraPipeline":
        if ltx2_dir:
            _add_ltx2_to_path(ltx2_dir)

        import torch
        from ltx_core.loader import LTXV_LORA_COMFY_RENAMING_MAP, LoraPathStrengthAndSDOps
        from ltx_pipelines.ic_lora import ICLoraPipeline as RawPipeline
        from ltx_pipelines.utils.types import OffloadMode

        torch_device = torch.device(device)
        offload = {
            "none": OffloadMode.NONE,
            "partial": getattr(OffloadMode, "PARTIAL", OffloadMode.NONE),
            "full": getattr(OffloadMode, "FULL", OffloadMode.NONE),
        }.get(offload_mode.lower(), OffloadMode.NONE)

        lora_list = tuple(
            LoraPathStrengthAndSDOps(
                path=lc.path,
                strength=float(lc.strength),
                sd_ops=LTXV_LORA_COMFY_RENAMING_MAP,
            )
            for lc in loras
        )

        raw = RawPipeline(
            distilled_checkpoint_path=distilled_checkpoint,
            spatial_upsampler_path=spatial_upsampler,
            gemma_root=gemma_root,
            loras=lora_list,
            device=torch_device,
            offload_mode=offload,
        )
        return cls(raw_pipeline=raw)

    def render(self, req: ShotRequest) -> RenderResult:
        from ltx_pipelines.utils.args import ImageConditioningInput
        from ltx_pipelines.utils.media_io import encode_video
        from ltx_core.model.video_vae import TilingConfig, get_video_chunks_number

        t0 = time.time()
        num_frames = int(round(req.duration_seconds * req.fps))
        # LTX-2 latent VAE requires (num_frames - 1) % 8 == 0 — see assert_resolution helpers.
        # Round up to the nearest valid count.
        num_frames = ((num_frames - 1) // 8) * 8 + 1

        images = [
            ImageConditioningInput(ri.path, ri.frame_idx, float(ri.strength), int(ri.crf))
            for ri in req.ref_images
        ]
        video_conditioning = [(rv.path, float(rv.strength)) for rv in req.ref_videos]

        raw_kwargs = dict(
            prompt=req.prompt,
            seed=int(req.seed),
            height=int(req.height),
            width=int(req.width),
            num_frames=int(num_frames),
            frame_rate=float(req.fps),
            images=images,
            video_conditioning=video_conditioning,
            conditioning_attention_strength=float(req.conditioning_attention_strength),
            skip_stage_2=bool(req.skip_stage_2),
        )
        raw_kwargs = MOTION_HOOK(req, raw_kwargs)

        video_iter, audio = self._raw(**raw_kwargs)

        tiling_config = TilingConfig.default()
        video_chunks_number = get_video_chunks_number(num_frames, tiling_config)

        output_path = req.output_path
        encoded_path = output_path
        if req.trim_head_seconds > 0:
            encoded_path = output_path + ".untrimmed.mp4"
        os.makedirs(os.path.dirname(output_path) or ".", exist_ok=True)

        encode_video(
            video=video_iter,
            fps=float(req.fps),
            audio=audio,
            output_path=encoded_path,
            video_chunks_number=video_chunks_number,
        )

        final_frames = num_frames
        if req.trim_head_seconds > 0:
            drop = int(round(req.trim_head_seconds * req.fps))
            final_frames = trim_video_head(encoded_path, output_path, drop, req.fps)
            try:
                os.remove(encoded_path)
            except OSError:
                pass

        elapsed = time.time() - t0
        log.info("render done: %s (%.1fs, %d frames)", output_path, elapsed, final_frames)
        return RenderResult(output_path=output_path, elapsed_seconds=elapsed, num_frames=final_frames)
