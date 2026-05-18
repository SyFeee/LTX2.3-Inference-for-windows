import uuid
from pathlib import Path

from fastapi import FastAPI, HTTPException, UploadFile, File
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

from . import gpu, inference, settings
from .jobs import manager

ROOT = Path(__file__).resolve().parent.parent
WEB_DIR = ROOT / "web"

app = FastAPI(title="Window-Ltx", version="0.2")


class RefImageIn(BaseModel):
    path: str
    frame_idx: int = 0
    strength: float = 1.0
    crf: int = 33


class RefVideoIn(BaseModel):
    path: str
    strength: float = 0.7


class LoraIn(BaseModel):
    path: str
    strength: float = 1.0
    name: str | None = None


class GenerateRequest(BaseModel):
    prompt: str
    ref_images: list[RefImageIn] = []
    ref_videos: list[RefVideoIn] = []
    loras: list[LoraIn] = []
    duration_seconds: float = 5.0
    trim_head_seconds: float = 0.0
    width: int = 1280
    height: int = 704
    fps: float = 24.0
    seed: int = 42
    motion_intensity: str = "medium"
    skip_stage_2: bool = False


@app.get("/")
def index():
    return FileResponse(WEB_DIR / "index.html")


@app.get("/api/config")
def get_config():
    cfg = settings.load()
    cfg["_problems"] = settings.validate(cfg)
    return cfg


@app.post("/api/config")
def post_config(payload: dict):
    saved = settings.save(payload)
    saved["_problems"] = settings.validate(saved)
    return saved


@app.get("/api/gpu")
def get_gpu():
    return gpu.gather_info()


@app.get("/api/health")
def health():
    cfg = settings.load()
    return {
        "ok": True,
        "config_problems": settings.validate(cfg),
        "gpu": gpu.gather_info(),
    }


@app.post("/api/generate")
def post_generate(req: GenerateRequest):
    cfg = settings.load()
    problems = settings.validate(cfg)
    if problems:
        raise HTTPException(status_code=400, detail={"problems": problems})
    job = inference.submit(req.model_dump())
    return {"id": job.id, "status": job.status}


@app.get("/api/jobs")
def list_jobs():
    return [j.to_public() for j in manager.list()]


@app.get("/api/jobs/{job_id}")
def get_job(job_id: str):
    job = manager.get(job_id)
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    return job.to_public()


@app.get("/api/jobs/{job_id}/log")
def get_log(job_id: str, offset: int = 0):
    job = manager.get(job_id)
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    lines = list(job.log)
    return {"lines": lines[offset:], "total": len(lines), "status": job.status}


@app.get("/api/jobs/{job_id}/video")
def get_video(job_id: str):
    job = manager.get(job_id)
    if not job or not job.output_path or not Path(job.output_path).exists():
        raise HTTPException(status_code=404, detail="Video not ready")
    return FileResponse(job.output_path, media_type="video/mp4", filename=Path(job.output_path).name)


@app.post("/api/jobs/{job_id}/cancel")
def cancel(job_id: str):
    ok = manager.cancel(job_id)
    if not ok:
        raise HTTPException(status_code=400, detail="Cannot cancel")
    return {"ok": True}


@app.post("/api/upload")
async def upload(file: UploadFile = File(...)):
    cfg = settings.load()
    uploads = Path(cfg["uploads_dir"])
    uploads.mkdir(parents=True, exist_ok=True)
    suffix = Path(file.filename or "").suffix or ".bin"
    dest = uploads / f"{uuid.uuid4().hex[:12]}{suffix}"
    with dest.open("wb") as f:
        while chunk := await file.read(1 << 20):
            f.write(chunk)
    return {"path": str(dest)}


app.mount("/web", StaticFiles(directory=str(WEB_DIR)), name="web")
