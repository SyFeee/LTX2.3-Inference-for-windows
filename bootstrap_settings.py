"""Run after install to populate settings.json from the local layout."""

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent
sys.path.insert(0, str(ROOT))

from server import gpu, settings

LTX2 = ROOT / "ltx-2"
MODELS = LTX2 / "models"


def _first(*candidates: Path) -> str:
    for c in candidates:
        if c.exists():
            return str(c)
    return ""


def find_checkpoint() -> str:
    pool = list(MODELS.rglob("*distilled*.safetensors")) or list(MODELS.rglob("*.safetensors"))
    pool = [p for p in pool if "upscal" not in p.name.lower() and "upsampler" not in p.name.lower()]
    pool.sort(key=lambda p: len(p.parts))
    return str(pool[0]) if pool else ""


def find_upsampler() -> str:
    pool = list(MODELS.rglob("*upscal*.safetensors")) + list(MODELS.rglob("*upsampler*.safetensors"))
    pool.sort(key=lambda p: len(p.parts))
    return str(pool[0]) if pool else ""


def find_gemma() -> str:
    return _first(
        MODELS / "gemma-3-12b-it-qat-q4_0-unquantized",
        MODELS / "gemma-3-12b-it",
        MODELS / "gemma-3-1b-it",
        MODELS / "text_encoder",
    )


def main():
    info = gpu.gather_info()

    if info["cuda_available"]:
        device = "cuda:0"
    elif info["mps_available"]:
        device = "mps"
    else:
        device = "cpu"

    offload = {"none": "none", "partial": "partial", "full": "full"}.get(info["suggested_offload"], "none")

    saved = settings.save({
        "ltx2_dir": str(LTX2),
        "checkpoint_path": find_checkpoint(),
        "upsampler_path": find_upsampler(),
        "gemma_root": find_gemma(),
        "output_dir": str(ROOT / "outputs"),
        "uploads_dir": str(ROOT / "uploads"),
        "hf_home": str(LTX2 / "hf_cache"),
        "device": device,
        "offload_mode": offload,
    })

    print(json.dumps(saved, indent=2))
    problems = settings.validate(saved)
    if problems:
        rendered = [settings.format_problem(p) for p in problems]
        print("\nWARNING: " + "; ".join(rendered), file=sys.stderr)


if __name__ == "__main__":
    main()
