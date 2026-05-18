"""Boot the Window-Ltx server on the first free port, open browser, run uvicorn."""

import os
import socket
import sys
import threading
import webbrowser
from pathlib import Path

PREFERRED_PORTS = [7860, 7861, 7862, 7863, 7864, 7865, 9876, 9877, 9878]


def is_free(port: int) -> bool:
    s = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    try:
        s.bind(("127.0.0.1", port))
        return True
    except OSError:
        return False
    finally:
        s.close()


def pick_port() -> int:
    override = os.environ.get("WINDOWLTX_PORT")
    if override:
        try:
            return int(override)
        except ValueError:
            print(f"WINDOWLTX_PORT={override!r} is not a number; ignoring.", file=sys.stderr)

    for port in PREFERRED_PORTS:
        if is_free(port):
            return port

    # Everything preferred is taken — let the OS pick a free ephemeral port.
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        s.bind(("127.0.0.1", 0))
        return s.getsockname()[1]


def open_browser_later(url: str, delay: float = 1.5) -> None:
    threading.Timer(delay, lambda: webbrowser.open(url)).start()


def main() -> None:
    sys.path.insert(0, str(Path(__file__).resolve().parent))

    try:
        import uvicorn
    except ImportError:
        print(
            "uvicorn is not installed. Run: python -m pip install -r requirements.txt",
            file=sys.stderr,
        )
        sys.exit(1)

    port = pick_port()
    url = f"http://127.0.0.1:{port}"
    print(f"Window-Ltx → {url}", flush=True)

    if os.environ.get("WINDOWLTX_NO_BROWSER") != "1":
        open_browser_later(url)

    uvicorn.run(
        "server.main:app",
        host="127.0.0.1",
        port=port,
        log_level=os.environ.get("WINDOWLTX_LOG_LEVEL", "info"),
        access_log=False,
    )


if __name__ == "__main__":
    main()
