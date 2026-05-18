module.exports = {
  run: [
    { method: "fs.rm", params: { path: "app/env" } },
    { method: "fs.rm", params: { path: "app/.venv" } },
    { method: "fs.rm", params: { path: "app/config.json" } },
    { method: "fs.rm", params: { path: "app/hf_cache" } },
    { method: "fs.rm", params: { path: "settings.json" } },
    {
      method: "notify",
      params: { html: "Environment removed. Run <b>Install</b> again to rebuild." },
    },
  ],
}
