$ErrorActionPreference = "Stop"
Set-Location -Path $PSScriptRoot

if (-not (Get-Command python -ErrorAction SilentlyContinue)) {
  Write-Error "Python is not on PATH. Install Python 3.10+ and retry."
  exit 1
}

try {
  & python -c "import fastapi, uvicorn" 2>$null
} catch {
  Write-Host "Installing server dependencies..." -ForegroundColor Cyan
  & python -m pip install --upgrade pip
  & python -m pip install -r requirements.txt
  if ($LASTEXITCODE -ne 0) { Write-Error "Dependency install failed"; exit 1 }
}

& python launcher.py
