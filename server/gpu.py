import sys


def gather_info() -> dict:
    info = {
        "platform": sys.platform,
        "gpu": "cpu",
        "device_name": None,
        "vram_gb": 0,
        "cuda_available": False,
        "mps_available": False,
        "torch_version": None,
        "suggested_dtype": "float32",
        "suggested_offload": "full",
    }

    try:
        import torch
    except ImportError:
        info["error"] = "PyTorch is not installed in the server's Python."
        return info

    info["torch_version"] = torch.__version__
    info["cuda_available"] = torch.cuda.is_available()
    info["mps_available"] = bool(getattr(torch.backends, "mps", None) and torch.backends.mps.is_available())

    if info["cuda_available"]:
        props = torch.cuda.get_device_properties(0)
        vram = round(props.total_memory / (1024 ** 3), 1)
        info.update(
            gpu="nvidia",
            device_name=props.name,
            vram_gb=vram,
            suggested_dtype="bfloat16" if torch.cuda.is_bf16_supported() else "float16",
            suggested_offload="none" if vram >= 24 else "partial" if vram >= 16 else "full",
        )
    elif info["mps_available"]:
        info.update(gpu="mps", device_name="Apple Silicon", suggested_dtype="float16", suggested_offload="partial")

    return info
