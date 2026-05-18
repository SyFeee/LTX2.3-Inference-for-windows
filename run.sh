#!/usr/bin/env bash
set -e
cd "$(dirname "$0")"

if ! command -v python3 >/dev/null 2>&1; then
  echo "python3 is not on PATH. Install Python 3.10+ and retry."
  exit 1
fi

if ! python3 -c "import fastapi, uvicorn" >/dev/null 2>&1; then
  echo "Installing server dependencies..."
  python3 -m pip install --upgrade pip
  python3 -m pip install -r requirements.txt
fi

exec python3 launcher.py
