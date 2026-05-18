module.exports = {
  run: [
    {
      when: "{{platform === 'win32' && gpu === 'nvidia'}}",
      method: "shell.run",
      params: {
        venv: "env",
        path: "app",
        message: "pip install torch==2.4.1 torchvision==0.19.1 torchaudio==2.4.1 --index-url https://download.pytorch.org/whl/cu124",
      },
      next: null,
    },
    {
      when: "{{platform === 'linux' && gpu === 'nvidia'}}",
      method: "shell.run",
      params: {
        venv: "env",
        path: "app",
        message: "pip install torch==2.4.1 torchvision==0.19.1 torchaudio==2.4.1 --index-url https://download.pytorch.org/whl/cu124",
      },
      next: null,
    },
    {
      when: "{{platform === 'darwin'}}",
      method: "shell.run",
      params: {
        venv: "env",
        path: "app",
        message: "pip install torch==2.4.1 torchvision==0.19.1 torchaudio==2.4.1",
      },
      next: null,
    },
    {
      method: "shell.run",
      params: {
        venv: "env",
        path: "app",
        message: "pip install torch==2.4.1 torchvision==0.19.1 torchaudio==2.4.1",
      },
    },
  ],
}
