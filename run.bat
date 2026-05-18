@echo off
setlocal
cd /d "%~dp0"

where python >nul 2>&1
if errorlevel 1 (
  echo Python is not on PATH. Install Python 3.10+ and retry.
  exit /b 1
)

python -c "import fastapi, uvicorn" 2>nul
if errorlevel 1 (
  echo Installing server dependencies...
  python -m pip install --upgrade pip
  python -m pip install -r requirements.txt
  if errorlevel 1 (
    echo Failed to install server dependencies.
    exit /b 1
  )
)

python launcher.py
endlocal
