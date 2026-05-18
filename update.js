module.exports = {
  run: [
    {
      method: "shell.run",
      params: { path: "app", message: "git pull" },
    },
    {
      method: "shell.run",
      params: {
        venv: "env",
        path: "app",
        message: "uv pip sync pyproject.toml",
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
      params: { html: "LTX-2.3 updated." },
    },
  ],
}
