const HF_ENV = {
  HF_HUB_DISABLE_TELEMETRY: "1",
  HF_HUB_DISABLE_SYMLINKS_WARNING: "1",
  HF_HUB_ENABLE_HF_TRANSFER: "1",
  HF_HOME: "{{cwd}}/app/hf_cache",
}

module.exports = {
  run: [
    {
      when: "{{platform === 'win32'}}",
      method: "shell.run",
      params: {
        message: "reg query \"HKLM\\SYSTEM\\CurrentControlSet\\Control\\FileSystem\" /v LongPathsEnabled",
        on: [
          {
            event: "/0x0/",
            run: {
              method: "notify",
              params: {
                html: "<b>Windows long paths are disabled.</b> LTX-2.3 model files exceed 260 chars and may fail to download. Open an <i>elevated</i> PowerShell and run:<br><code>reg add \"HKLM\\SYSTEM\\CurrentControlSet\\Control\\FileSystem\" /v LongPathsEnabled /t REG_DWORD /d 1 /f</code><br>Then restart Windows and re-run Install.",
              },
            },
          },
        ],
      },
    },
    {
      method: "shell.run",
      params: { message: "git clone https://github.com/Lightricks/LTX-2.git app" },
    },
    {
      method: "shell.run",
      params: { path: "app", message: "python -m venv env" },
    },
    {
      method: "shell.run",
      params: {
        venv: "env",
        path: "app",
        message: "python -m pip install --upgrade pip uv",
      },
    },
    {
      method: "script.start",
      params: { uri: "torch.js" },
    },
    {
      method: "shell.run",
      params: {
        venv: "env",
        path: "app",
        message: "uv pip install -r pyproject.toml --extra inference",
        on: [
          {
            event: "/error/i",
            run: { method: "shell.run", params: { venv: "env", path: "app", message: "uv pip sync pyproject.toml" } },
          },
        ],
      },
    },
    {
      when: "{{gpu === 'nvidia' && vram >= 16}}",
      method: "shell.run",
      params: {
        venv: "env",
        path: "app",
        message: "pip install xformers --index-url https://download.pytorch.org/whl/cu124",
        on: [{ event: "/error/i", "break": true }],
      },
    },
    {
      when: "{{gpu === 'nvidia'}}",
      method: "shell.run",
      params: {
        venv: "env",
        path: "app",
        message: "pip install flash-attn --no-build-isolation",
        on: [{ event: "/error/i", "break": true }],
      },
    },
    {
      when: "{{gpu === 'nvidia' && platform !== 'win32'}}",
      method: "shell.run",
      params: {
        venv: "env",
        path: "app",
        message: "pip install triton",
        on: [{ event: "/error/i", "break": true }],
      },
    },
    {
      method: "shell.run",
      params: {
        venv: "env",
        path: "app",
        message: "pip install fastapi \"uvicorn[standard]\" python-multipart pydantic \"huggingface_hub[hf_transfer]\" safetensors accelerate",
      },
    },
    {
      method: "shell.run",
      params: {
        venv: "env",
        path: "app",
        env: HF_ENV,
        message: [
          "huggingface-cli download Lightricks/LTX-2 --include \"ltx-2.3-22b-distilled-1.1.safetensors\" --local-dir models",
          "huggingface-cli download Lightricks/LTX-2 --include \"upscalers/*\" --local-dir models",
          "huggingface-cli download google/gemma-3-1b-it --local-dir models/gemma-3-1b-it",
        ],
      },
    },
    {
      method: "shell.run",
      params: {
        venv: "app/env",
        message: "python bootstrap_settings.py",
      },
    },
    {
      method: "notify",
      params: {
        html: "LTX-2.3 install complete. Click <b>Start</b> in the menu to launch the web UI.",
      },
    },
  ],
}
