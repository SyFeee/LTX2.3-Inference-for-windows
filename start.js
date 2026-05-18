module.exports = {
  daemon: true,
  run: [
    {
      method: "shell.run",
      params: {
        venv: "app/env",
        env: {
          HF_HUB_DISABLE_TELEMETRY: "1",
          HF_HUB_DISABLE_SYMLINKS_WARNING: "1",
          HF_HUB_ENABLE_HF_TRANSFER: "1",
          HF_HOME: "{{cwd}}/app/hf_cache",
          WINDOWLTX_NO_BROWSER: "1",
        },
        message: "python launcher.py",
        on: [
          {
            event: "/Uvicorn running on\\s+(https?:\\/\\/\\S+)/",
            done: true,
          },
        ],
      },
    },
    {
      method: "local.set",
      params: { url: "{{input.event[0]}}" },
    },
    {
      method: "proxy.start",
      params: { url: "{{input.event[0]}}" },
    },
    {
      method: "notify",
      params: {
        html: "LTX-2.3 is running. <a href=\"{{input.event[0]}}\" target=\"_blank\">Open Web UI</a>",
        href: "{{input.event[0]}}",
      },
    },
    { method: "process.wait" },
  ],
}
