module.exports = {
  version: "3.6",
  title: "LTX-2.3 (Windows)",
  description: "Lightricks LTX-2.3 video generation (22B distilled-1.1) with a Gradio UI. Auto-detects GPU and configures offload.",
  icon: "icon.png",
  menu: async (kernel, info) => {
    const installed = info.exists("app/env")
    const running = {
      install: info.running("install.js"),
      start: info.running("start.js"),
      update: info.running("update.js"),
      reset: info.running("reset.js"),
    }

    if (running.install) {
      return [{ icon: "fa-solid fa-plug", text: "Installing", href: "install.js" }]
    }
    if (running.update) {
      return [{ icon: "fa-solid fa-rotate", text: "Updating", href: "update.js" }]
    }
    if (running.reset) {
      return [{ icon: "fa-solid fa-broom", text: "Resetting", href: "reset.js" }]
    }
    if (running.start) {
      const local = info.local("start.js")
      const items = [{ icon: "fa-solid fa-spinner fa-spin", text: "Running", href: "start.js" }]
      if (local && local.url) {
        items.unshift({ icon: "fa-solid fa-rocket", text: "Open Web UI", href: local.url })
      }
      return items
    }
    if (installed) {
      return [
        { icon: "fa-solid fa-power-off", text: "Start", href: "start.js" },
        { icon: "fa-solid fa-rotate", text: "Update", href: "update.js" },
        { icon: "fa-solid fa-broom", text: "Reset", href: "reset.js" },
      ]
    }
    return [{ icon: "fa-solid fa-plug", text: "Install", href: "install.js" }]
  },
}
