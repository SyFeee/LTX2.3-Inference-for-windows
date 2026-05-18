import json
import os
from pathlib import Path
from threading import Lock

ROOT = Path(__file__).resolve().parent.parent
SETTINGS_PATH = ROOT / "settings.json"
_lock = Lock()

DEFAULTS = {
    "ltx2_dir": str(ROOT / "ltx-2"),
    "checkpoint_path": "",
    "upsampler_path": "",
    "gemma_root": "",
    "lora_root": "",
    "output_dir": str(ROOT / "outputs"),
    "uploads_dir": str(ROOT / "uploads"),
    "hf_home": str(ROOT / "hf_cache"),
    "device": "cuda:0",
    "offload_mode": "none",
    "use_production_loras": False,
}

REQUIRED_PATH_FIELDS = ("ltx2_dir", "checkpoint_path", "upsampler_path", "gemma_root")

_DEFAULT_LABELS = {
    "ltx2_dir": "LTX-2 repo directory",
    "checkpoint_path": "Checkpoint path",
    "upsampler_path": "Spatial upsampler path",
    "gemma_root": "Gemma text encoder directory",
    "lora_root": "LoRA stack directory",
}


def load():
    with _lock:
        if SETTINGS_PATH.exists():
            data = json.loads(SETTINGS_PATH.read_text(encoding="utf-8"))
        else:
            data = {}
        return {**DEFAULTS, **data}


def save(data: dict) -> dict:
    merged = {**DEFAULTS, **load(), **data}
    with _lock:
        SETTINGS_PATH.write_text(json.dumps(merged, indent=2), encoding="utf-8")
    for key in ("output_dir", "uploads_dir", "hf_home"):
        path = merged.get(key)
        if path:
            os.makedirs(path, exist_ok=True)
    return merged


def validate(settings: dict) -> list[dict]:
    problems: list[dict] = []
    for key in REQUIRED_PATH_FIELDS:
        raw = settings.get(key) or ""
        value = raw.strip() if isinstance(raw, str) else ""
        if not value:
            problems.append({"code": "not_set", "field": key})
        elif not Path(value).exists():
            problems.append({"code": "not_found", "field": key, "path": value})
    return problems


def format_problem(p: dict) -> str:
    label = _DEFAULT_LABELS.get(p["field"], p["field"])
    if p["code"] == "not_set":
        return f"{label} is not set"
    if p["code"] == "not_found":
        return f"{label} not found at: {p.get('path', '')}"
    return f"{label}: {p['code']}"
