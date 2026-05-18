const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

const I18N = {
  en: {
    "lang.label": "EN",
    "tab.generate": "Generate", "tab.setup": "Setup", "tab.jobs": "Jobs", "tab.status": "Status",

    "generate.title": "Generate video",
    "generate.prompt": "Prompt",
    "generate.prompt_ph": "[Scene] ...\n[Characters] ...\n[Shot and action] ...\nCinematic lighting, 35mm medium shot, warm tone.",
    "generate.duration": "Duration (s)",
    "generate.trim_head": "Trim head (s)",
    "generate.motion": "Motion intensity",
    "generate.fps": "FPS",
    "generate.width": "Width",
    "generate.height": "Height",
    "generate.seed": "Seed",
    "generate.skip_stage_2": "Skip Stage 2",
    "generate.submit": "Generate",

    "motion.static": "static", "motion.slow": "slow", "motion.medium": "medium", "motion.fast": "fast",

    "refimg.title": "Reference images (identity)",
    "refimg.add": "+ Add reference image",
    "refimg.col_file": "Image file",
    "refimg.col_strength": "Strength",
    "refimg.col_strength_tip": "Identity-conditioning strength. 1.0 = strong character likeness, 0.5 = softer.",
    "refimg.col_name": "Name",
    "refimg.help": "Character portraits (PNG/JPG). One per character in the shot. Default strength 1.0.",

    "refvid.title": "Reference videos (continuity)",
    "refvid.add": "+ Add reference video",
    "refvid.col_file": "Video file",
    "refvid.col_strength": "Strength",
    "refvid.col_strength_tip": "IC-LoRA anchor strength. 0.5 = loose, 0.7 = firm, 1.0 = replay.",
    "refvid.col_name": "Name",
    "refvid.help": "Short clips for temporal anchoring (chained continuity). Use a 0.5s tail of the prior shot at strength 0.7. Long clips replay the prior scene.",

    "lora.title": "LoRAs (optional)",
    "lora.add": "+ Add LoRA",
    "lora.col_file": "LoRA file (.safetensors)",
    "lora.col_strength": "Strength",
    "lora.col_strength_tip": "Multiplier. 0 = disabled, 1.0 = full effect.",
    "lora.col_name": "Name",
    "lora.help": "Per-shot LoRAs require a pipeline rebuild. For now, configure the boot-time stack via lora_root in Setup.",

    "kf.no_file": "no file",
    "kf.uploading": "uploading…",
    "kf.upload_failed": "upload failed",

    "setup.title": "Setup",
    "setup.intro": "Point the app at your LTX-2.3 install. The backend imports LTX-2's Python packages in-process, so no Python venv path is needed.",
    "setup.ltx2_dir": "LTX-2 repo directory",
    "setup.ltx2_dir_help": "Folder containing <code>packages/ltx-pipelines/</code> and <code>packages/ltx-core/</code>.",
    "setup.checkpoint": "Checkpoint path",
    "setup.upsampler": "Spatial upsampler path",
    "setup.upsampler_help": "Required for Stage 2 (full quality). 2x spatial upsampler.",
    "setup.gemma_root": "Gemma text encoder directory",
    "setup.lora_root": "LoRA stack directory (optional)",
    "setup.lora_root_help": "Directory of <code>.safetensors</code> LoRAs, or a <code>lora-stack.json</code> manifest.",
    "setup.use_production_loras": "Use LoRA stack on boot",
    "setup.device": "Device",
    "setup.offload": "Offload mode",
    "setup.offload_none": "none (≥24GB VRAM)",
    "setup.offload_partial": "partial (16–24GB)",
    "setup.offload_full": "full (<16GB)",
    "setup.hf_home": "HF cache (HF_HOME)",
    "setup.output_dir": "Output directory",
    "setup.uploads_dir": "Uploads directory",
    "setup.save": "Save settings",
    "setup.autofill": "Apply GPU suggestions",
    "setup.saved": "Saved.",
    "setup.saved_with_problems": "Saved, but:",
    "setup.warning_header": "Setup incomplete — fix on the Setup tab:",

    "jobs.title": "Jobs",
    "jobs.empty": "No jobs yet. Submit one from the Generate tab.",
    "jobs.col_id": "ID", "jobs.col_status": "Status", "jobs.col_created": "Created", "jobs.col_prompt": "Prompt",
    "jobs.job": "Job", "jobs.cancel": "Cancel", "jobs.close": "Close",

    "status.title": "Status", "status.refresh": "Refresh",

    "job_status.queued": "queued", "job_status.running": "running",
    "job_status.done": "done", "job_status.error": "error", "job_status.cancelled": "cancelled",

    "msg.generate_failed": "Generate failed:",

    "field.ltx2_dir": "LTX-2 repo directory",
    "field.checkpoint_path": "Checkpoint path",
    "field.upsampler_path": "Spatial upsampler path",
    "field.gemma_root": "Gemma text encoder directory",
    "problem.not_set": "%{label} is not set",
    "problem.not_found": "%{label} not found at: %{path}",
  },
  zh: {
    "lang.label": "中文",
    "tab.generate": "生成", "tab.setup": "设置", "tab.jobs": "任务", "tab.status": "状态",

    "generate.title": "生成视频",
    "generate.prompt": "提示词",
    "generate.prompt_ph": "[场景] ...\n[角色] ...\n[镜头与情节] ...\n电影级布光, 35mm 中景, 温暖色调。",
    "generate.duration": "时长 (秒)",
    "generate.trim_head": "裁掉开头 (秒)",
    "generate.motion": "运动强度",
    "generate.fps": "帧率",
    "generate.width": "宽度",
    "generate.height": "高度",
    "generate.seed": "随机种子",
    "generate.skip_stage_2": "跳过 Stage 2",
    "generate.submit": "生成",

    "motion.static": "静止", "motion.slow": "缓慢", "motion.medium": "中等", "motion.fast": "快速",

    "refimg.title": "参考图 (身份)",
    "refimg.add": "+ 添加参考图",
    "refimg.col_file": "图像文件",
    "refimg.col_strength": "强度",
    "refimg.col_strength_tip": "身份条件强度。1.0 = 强角色相似度, 0.5 = 较弱。",
    "refimg.col_name": "名称",
    "refimg.help": "角色肖像 (PNG/JPG)。镜头中每个角色一张。默认强度 1.0。",

    "refvid.title": "参考视频 (连续性)",
    "refvid.add": "+ 添加参考视频",
    "refvid.col_file": "视频文件",
    "refvid.col_strength": "强度",
    "refvid.col_strength_tip": "IC-LoRA 锚定强度。0.5 = 松散, 0.7 = 稳固, 1.0 = 重放。",
    "refvid.col_name": "名称",
    "refvid.help": "用于时间锚定的短视频片段。建议使用前一镜头末尾的 0.5 秒作为锚点, 强度 0.7。长片段会重放前一场景。",

    "lora.title": "LoRA (可选)",
    "lora.add": "+ 添加 LoRA",
    "lora.col_file": "LoRA 文件 (.safetensors)",
    "lora.col_strength": "强度",
    "lora.col_strength_tip": "乘数。0 = 禁用, 1.0 = 完全应用。",
    "lora.col_name": "名称",
    "lora.help": "每镜头 LoRA 需要重建管线。请在「设置」中通过 lora_root 配置启动时 LoRA 堆栈。",

    "kf.no_file": "未选择",
    "kf.uploading": "上传中…",
    "kf.upload_failed": "上传失败",

    "setup.title": "设置",
    "setup.intro": "将应用指向您的 LTX-2.3 安装。后端直接导入 LTX-2 的 Python 包, 无需 Python 虚拟环境路径。",
    "setup.ltx2_dir": "LTX-2 仓库目录",
    "setup.ltx2_dir_help": "包含 <code>packages/ltx-pipelines/</code> 和 <code>packages/ltx-core/</code> 的目录。",
    "setup.checkpoint": "模型权重路径",
    "setup.upsampler": "空间上采样器路径",
    "setup.upsampler_help": "Stage 2 (全质量) 所必需。2 倍空间上采样器。",
    "setup.gemma_root": "Gemma 文本编码器目录",
    "setup.lora_root": "LoRA 堆栈目录 (可选)",
    "setup.lora_root_help": "包含 <code>.safetensors</code> LoRA 的目录, 或带显式强度的 <code>lora-stack.json</code> 清单。",
    "setup.use_production_loras": "启动时加载 LoRA 堆栈",
    "setup.device": "设备",
    "setup.offload": "卸载模式",
    "setup.offload_none": "关闭 (≥24GB 显存)",
    "setup.offload_partial": "部分 (16–24GB)",
    "setup.offload_full": "完全 (<16GB)",
    "setup.hf_home": "HF 缓存 (HF_HOME)",
    "setup.output_dir": "输出目录",
    "setup.uploads_dir": "上传目录",
    "setup.save": "保存设置",
    "setup.autofill": "应用 GPU 建议",
    "setup.saved": "已保存。",
    "setup.saved_with_problems": "已保存,但:",
    "setup.warning_header": "设置不完整 — 请在「设置」标签页修复:",

    "jobs.title": "任务",
    "jobs.empty": "暂无任务。请从「生成」标签页提交。",
    "jobs.col_id": "ID", "jobs.col_status": "状态", "jobs.col_created": "创建时间", "jobs.col_prompt": "提示词",
    "jobs.job": "任务", "jobs.cancel": "取消", "jobs.close": "关闭",

    "status.title": "状态", "status.refresh": "刷新",

    "job_status.queued": "排队中", "job_status.running": "运行中",
    "job_status.done": "完成", "job_status.error": "错误", "job_status.cancelled": "已取消",

    "msg.generate_failed": "生成失败:",

    "field.ltx2_dir": "LTX-2 仓库目录",
    "field.checkpoint_path": "模型权重路径",
    "field.upsampler_path": "空间上采样器路径",
    "field.gemma_root": "Gemma 文本编码器目录",
    "problem.not_set": "%{label} 未设置",
    "problem.not_found": "%{label} 未找到: %{path}",
  },
};

function formatProblem(p) {
  const label = t("field." + p.field) || p.field;
  return t("problem." + p.code).replace("%{label}", label).replace("%{path}", p.path || "");
}

let LANG = localStorage.getItem("lang") || (navigator.language && navigator.language.toLowerCase().startsWith("zh") ? "zh" : "en");

function t(key) {
  return (I18N[LANG] && I18N[LANG][key]) || (I18N.en[key] !== undefined ? I18N.en[key] : key);
}

function applyLang(lang) {
  LANG = lang;
  localStorage.setItem("lang", lang);
  document.documentElement.lang = lang === "zh" ? "zh-CN" : "en";
  $("#lang-toggle").textContent = t("lang.label");
  $$("[data-i18n]").forEach((el) => {
    const key = el.dataset.i18n;
    const html = t(key);
    if (key.endsWith("_help") || key.endsWith("_intro")) el.innerHTML = html;
    else el.textContent = html;
  });
  $$("[data-i18n-placeholder]").forEach((el) => { el.placeholder = t(el.dataset.i18nPlaceholder); });
  $$("[data-i18n-title]").forEach((el) => { el.title = t(el.dataset.i18nTitle); });
  if (state.selectedJobId) refreshJobDetail();
  if ($("#tab-jobs").classList.contains("active")) refreshJobs();
}

$("#lang-toggle").addEventListener("click", () => applyLang(LANG === "en" ? "zh" : "en"));

const state = { selectedJobId: null, jobsTimer: null, logOffset: 0 };

function showTab(name) {
  $$(".tab").forEach((tab) => tab.classList.toggle("active", tab.dataset.tab === name));
  $$(".tab-panel").forEach((p) => p.classList.toggle("active", p.id === `tab-${name}`));
  if (name === "jobs") startJobsPolling(); else stopJobsPolling();
  if (name === "status") refreshStatus();
  if (name === "setup" || name === "generate") loadConfig();
}

$$(".tab").forEach((tab) => tab.addEventListener("click", () => showTab(tab.dataset.tab)));

async function api(path, opts = {}) {
  const res = await fetch(path, {
    headers: { "Content-Type": "application/json", ...(opts.headers || {}) },
    ...opts,
  });
  if (!res.ok) {
    let detail;
    try { detail = await res.json(); } catch { detail = await res.text(); }
    throw new Error(typeof detail === "string" ? detail : JSON.stringify(detail));
  }
  return res.json();
}

async function loadConfig() {
  const cfg = await api("/api/config");
  const form = $("#setup-form");
  for (const [k, v] of Object.entries(cfg)) {
    if (k.startsWith("_")) continue;
    const el = form.elements[k];
    if (el) el.value = typeof v === "boolean" ? String(v) : (v ?? "");
  }
  const warn = $("#config-warning");
  if (cfg._problems && cfg._problems.length) {
    warn.classList.remove("hidden");
    warn.innerHTML = `${t("setup.warning_header")}<br>• ` + cfg._problems.map(formatProblem).join("<br>• ");
  } else {
    warn.classList.add("hidden");
  }
}

$("#setup-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const data = Object.fromEntries(new FormData(e.target).entries());
  if (data.use_production_loras !== undefined) data.use_production_loras = data.use_production_loras === "true";
  try {
    const saved = await api("/api/config", { method: "POST", body: JSON.stringify(data) });
    const status = $("#setup-status");
    if (saved._problems && saved._problems.length) {
      status.innerHTML = `<div class="warn">${t("setup.saved_with_problems")} ${saved._problems.map(formatProblem).join("; ")}</div>`;
    } else {
      status.innerHTML = `<div class="warn" style="border-color:var(--ok);color:var(--ok)">${t("setup.saved")}</div>`;
    }
    setTimeout(() => (status.innerHTML = ""), 4000);
  } catch (err) {
    $("#setup-status").innerHTML = `<div class="warn" style="border-color:var(--err);color:var(--err)">${err.message}</div>`;
  }
});

$("#autofill-gpu").addEventListener("click", async () => {
  const gpu = await api("/api/gpu");
  const form = $("#setup-form");
  if (gpu.cuda_available) form.elements.device.value = "cuda:0";
  else if (gpu.mps_available) form.elements.device.value = "mps";
  else form.elements.device.value = "cpu";
  form.elements.offload_mode.value = gpu.suggested_offload;
});

// ---------- Row builders (DRY) ----------
function makeRowBuilder({ listId, accept, defaultStrength, addButtonId }) {
  function add(prefill = {}) {
    const list = document.getElementById(listId);
    const row = document.createElement("div");
    row.className = "keyframe-row";
    row.dataset.path = prefill.path || "";
    row.innerHTML = `
      <input type="file" accept="${accept}" />
      <input type="number" class="frame-input" value="${prefill.strength ?? defaultStrength}" min="0" max="2" step="0.05" />
      <small class="muted filename">${prefill.name || t("kf.no_file")}</small>
      <button type="button" class="remove" title="Remove">×</button>
    `;
    const fileInput = row.querySelector('input[type=file]');
    const filenameEl = row.querySelector('.filename');
    fileInput.addEventListener("change", async (e) => {
      const file = e.target.files[0];
      if (!file) { row.dataset.path = ""; filenameEl.textContent = t("kf.no_file"); return; }
      filenameEl.textContent = t("kf.uploading");
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      if (!res.ok) { filenameEl.textContent = t("kf.upload_failed"); row.dataset.path = ""; return; }
      const data = await res.json();
      row.dataset.path = data.path;
      filenameEl.textContent = file.name;
    });
    row.querySelector(".remove").addEventListener("click", () => row.remove());
    list.appendChild(row);
  }

  function collect() {
    return $$("#" + listId + " .keyframe-row")
      .filter((r) => r.dataset.path)
      .map((r) => ({
        path: r.dataset.path,
        strength: Number(r.querySelector(".frame-input").value),
        name: r.querySelector(".filename").textContent,
      }));
  }

  document.getElementById(addButtonId).addEventListener("click", () => add());
  return { add, collect };
}

const refimg = makeRowBuilder({ listId: "refimg-list", accept: "image/*", defaultStrength: 1.0, addButtonId: "add-refimg" });
const refvid = makeRowBuilder({ listId: "refvid-list", accept: "video/*", defaultStrength: 0.7, addButtonId: "add-refvid" });
const lora = makeRowBuilder({ listId: "loras-list", accept: ".safetensors,.pt,.ckpt,.bin", defaultStrength: 1.0, addButtonId: "add-lora" });

$("#generate-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const fd = new FormData(e.target);
  const payload = {
    prompt: fd.get("prompt"),
    ref_images: refimg.collect(),
    ref_videos: refvid.collect(),
    loras: lora.collect(),
    duration_seconds: Number(fd.get("duration_seconds")),
    trim_head_seconds: Number(fd.get("trim_head_seconds")),
    motion_intensity: fd.get("motion_intensity"),
    width: Number(fd.get("width")),
    height: Number(fd.get("height")),
    fps: Number(fd.get("fps")),
    seed: Number(fd.get("seed")),
    skip_stage_2: fd.get("skip_stage_2") === "true",
  };
  try {
    const job = await api("/api/generate", { method: "POST", body: JSON.stringify(payload) });
    state.selectedJobId = job.id;
    state.logOffset = 0;
    showTab("jobs");
    openJob(job.id);
  } catch (err) {
    let msg = err.message;
    try {
      const parsed = JSON.parse(msg);
      if (parsed.detail && Array.isArray(parsed.detail.problems)) {
        msg = parsed.detail.problems.map(formatProblem).join("; ");
      }
    } catch {}
    alert(`${t("msg.generate_failed")} ${msg}`);
  }
});

function startJobsPolling() {
  stopJobsPolling();
  refreshJobs();
  state.jobsTimer = setInterval(refreshJobs, 2000);
}
function stopJobsPolling() {
  if (state.jobsTimer) clearInterval(state.jobsTimer);
  state.jobsTimer = null;
}

async function refreshJobs() {
  const jobs = await api("/api/jobs");
  const list = $("#jobs-list");
  if (!jobs.length) {
    list.innerHTML = `<p class="muted">${t("jobs.empty")}</p>`;
    return;
  }
  const rows = jobs.map((j) => {
    const ts = new Date(j.created_at * 1000).toLocaleTimeString();
    const prompt = (j.params.prompt || "").slice(0, 60);
    return `<tr class="clickable" data-id="${j.id}">
      <td class="mono">${j.id}</td>
      <td><span class="badge ${j.status}">${t("job_status." + j.status)}</span></td>
      <td>${ts}</td>
      <td>${escapeHtml(prompt)}</td>
    </tr>`;
  }).join("");
  list.innerHTML = `<table><thead><tr>
    <th>${t("jobs.col_id")}</th><th>${t("jobs.col_status")}</th>
    <th>${t("jobs.col_created")}</th><th>${t("jobs.col_prompt")}</th>
  </tr></thead><tbody>${rows}</tbody></table>`;
  $$("#jobs-list tr.clickable").forEach((r) => r.addEventListener("click", () => openJob(r.dataset.id)));
  if (state.selectedJobId) refreshJobDetail();
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

async function openJob(id) {
  state.selectedJobId = id;
  state.logOffset = 0;
  $("#job-detail").classList.remove("hidden");
  $("#job-detail-id").textContent = id;
  $("#job-log").textContent = "";
  await refreshJobDetail();
}

async function refreshJobDetail() {
  if (!state.selectedJobId) return;
  const job = await api(`/api/jobs/${state.selectedJobId}`);
  const badge = $("#job-detail-status");
  badge.className = `badge ${job.status}`;
  badge.textContent = t("job_status." + job.status);

  const logRes = await api(`/api/jobs/${state.selectedJobId}/log?offset=${state.logOffset}`);
  if (logRes.lines.length) {
    const pre = $("#job-log");
    pre.textContent += logRes.lines.join("\n") + "\n";
    pre.scrollTop = pre.scrollHeight;
    state.logOffset = logRes.total;
  }

  const video = $("#job-video");
  if (job.status === "done") {
    video.src = `/api/jobs/${state.selectedJobId}/video?t=${Date.now()}`;
    video.classList.remove("hidden");
  } else {
    video.classList.add("hidden");
  }
}

$("#job-cancel").addEventListener("click", async () => {
  if (!state.selectedJobId) return;
  try { await api(`/api/jobs/${state.selectedJobId}/cancel`, { method: "POST" }); } catch {}
});

$("#job-close").addEventListener("click", () => {
  state.selectedJobId = null;
  $("#job-detail").classList.add("hidden");
});

async function refreshStatus() {
  const data = await api("/api/health");
  $("#status-json").textContent = JSON.stringify(data, null, 2);
}
$("#refresh-status").addEventListener("click", refreshStatus);

applyLang(LANG);
loadConfig();
