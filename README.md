# Window-Ltx

A standalone web app for **LTX-2.3** video generation. Wraps the `ICLoraPipeline`
from `Lightricks/LTX-2` in a FastAPI backend with a plain-HTML/JS frontend.
Supports reference-image identity conditioning, reference-video temporal
anchoring (continuity chaining), and a configurable LoRA stack.

Bilingual UI (English / 中文) with a one-click toggle in the header.

---

## Prerequisites

Tested with:

| Component | Version |
|---|---|
| Python | 3.10 – 3.12 |
| GPU | NVIDIA, ≥16 GB VRAM (24 GB recommended for full quality) |
| CUDA | 12.4+ |
| OS | Windows 10/11, Linux, macOS (CPU-only dev only) |

You must already have:

- The LTX-2 repo on disk (cloned by this repo as `./ltx-2/` — see *Install*)
- The LTX-2.3 distilled checkpoint: `ltx-2.3-22b-distilled-1.1.safetensors`
- The 2× spatial upsampler: `ltx-2.3-spatial-upscaler-x2-1.1.safetensors`
- A Gemma-3 text encoder directory (`gemma-3-12b-it` or the unquantized variant)

Download these from the Lightricks HuggingFace org. The app does not download
weights for you — it only orchestrates inference.

---

## Install

### Windows

```powershell
git clone <this repo> Window-Ltx
cd Window-Ltx
git clone --depth 1 https://github.com/Lightricks/LTX-2.git ltx-2
python -m pip install --upgrade pip
python -m pip install -r requirements.txt
python -m pip install -r ltx-2/packages/ltx-pipelines/requirements.txt  # if present
python -m pip install -e ltx-2/packages/ltx-core ltx-2/packages/ltx-pipelines
```

If `pip install -e` complains, you can skip it — the app adds the LTX-2 source
paths to `sys.path` at runtime, no install needed.

Install PyTorch with CUDA wheels separately:

```powershell
python -m pip install torch==2.4.1 torchvision==0.19.1 torchaudio==2.4.1 `
  --index-url https://download.pytorch.org/whl/cu124
```

### Linux

Same as Windows but use `pip` directly (no `-` line continuations). Tested on
Ubuntu 22.04 + CUDA 12.4.

### macOS (developer mode only — no generation possible)

```bash
git clone <this repo> Window-Ltx && cd Window-Ltx
git clone --depth 1 https://github.com/Lightricks/LTX-2.git ltx-2
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
```

The server boots and the UI works; actual generation requires CUDA so requests
will surface a torch error in the job log.

---

## Running

### Quickest path

```
Windows:  double-click  run.bat
PowerShell:               .\run.ps1
macOS/Linux:              ./run.sh
```

The launcher:

1. Verifies Python + uvicorn (auto-installs `requirements.txt` if missing)
2. Probes for a free port (`7860, 7861, ..., 9876+`) — works around Gradio /
   ComfyUI / Ollama / Jupyter collisions
3. Opens the browser to the chosen URL
4. Boots uvicorn

Override the port with an env var:

```
set WINDOWLTX_PORT=9000   (Windows)
export WINDOWLTX_PORT=9000  (Linux/macOS)
```

### Inside Pinokio

The repo also ships a Pinokio app shell (`pinokio.js`, `install.js`, `start.js`,
`update.js`, `reset.js`, `torch.js`). Drop the folder into `~/pinokio/api/` and
launch from Pinokio's UI. `install.js` will:

- Long-paths preflight on Windows
- Clone LTX-2 into `app/`
- Create venv, install torch (CUDA-aware), install LTX-2 deps
- Download checkpoint + upsampler + Gemma encoder from HF
- Run `bootstrap_settings.py` to pre-fill `settings.json`
- Then `start.js` launches the same FastAPI server inside Pinokio's proxy

Pinokio handles browser open via `proxy.start`; the launcher's own browser-open
is suppressed via `WINDOWLTX_NO_BROWSER=1`.

---

## Setup tab

Before your first generate, open the **Setup** tab and confirm every path:

| Field | What |
|---|---|
| LTX-2 repo directory | The cloned LTX-2 repo with `packages/ltx-pipelines/` and `packages/ltx-core/` |
| Checkpoint path | `ltx-2.3-22b-distilled-1.1.safetensors` |
| Spatial upsampler path | `ltx-2.3-spatial-upscaler-x2-1.1.safetensors` |
| Gemma text encoder directory | Folder containing the Gemma-3 weights and tokenizer |
| LoRA stack directory (optional) | Directory of `.safetensors` LoRAs, OR a `lora-stack.json` manifest |
| Use LoRA stack on boot | `on` to load the stack into the pipeline at boot |
| Device | `cuda:0` (or specific GPU index) |
| Offload mode | `none` (≥24GB), `partial` (16–24GB), or `full` (<16GB) |

Click **Apply GPU suggestions** to fill device + offload from a live torch
probe. Then **Save settings**. The yellow banner at the top of the Generate tab
disappears once all four required paths exist.

### LoRA stack manifest format

Create `<lora_root>/lora-stack.json`:

```json
[
  {"path": "ic-lora-portrait-wrap.safetensors", "strength": 1.0},
  {"path": "ic-lora-temporal-anchor.safetensors", "strength": 0.85},
  {"path": "subfolder/style_anime.safetensors", "strength": 0.6}
]
```

Paths can be relative (resolved against `lora_root`) or absolute. Without a
manifest, the runtime scans for `*.safetensors` at strength 1.0.

### Choosing the right strength

There's no universal correct value — strength controls how much the LoRA
modifies the base model (`0.0` = disabled, `1.0` = full as trained, `>1.0` =
amplified, often produces artifacts). Three sources of truth, in order:

#### 1. The LoRA file's own metadata

Most kohya-style LoRAs save training metadata inside the safetensors header.
Inspect any file with:

```python
from safetensors import safe_open

with safe_open("ic-lora-portrait-wrap.safetensors", framework="pt") as f:
    for k, v in (f.metadata() or {}).items():
        print(f"{k}: {v}")
```

Keys to look for:

| Key | What it tells you |
|---|---|
| `ss_network_alpha` | Training alpha — when `alpha == dim`, strength `1.0` reproduces the LoRA's trained intent |
| `ss_network_dim` (rank) | LoRA rank. Lower rank ≈ subtler effect, often tolerates higher strength |
| `ss_network_module` | Type (e.g. `networks.lora`) |
| `ss_resolution` | Training resolution — using a LoRA outside its training res often needs lower strength |
| `ss_tag_frequency` | Top training tokens — often tells you which prompts trigger the LoRA |
| `lora_strength_recommended` (vendor-specific) | Explicit recommendation, if the trainer wrote one |
| `ic_lora_reference_downscale_factor` (LTX-2 IC-LoRA) | Reference video downscale — the pipeline reads this automatically |

#### 2. Rules of thumb by LoRA type

What production users converge on after A/B testing:

| LoRA type | Typical strength | Why |
|---|---|---|
| **IC-LoRA (temporal anchoring)** — `ic-lora-portrait-wrap` style | `0.7 – 1.0` | Too low → no continuity. Too high → previous shot replays. `0.85` is the sweet spot for chained shots. |
| **Character / identity** | `0.7 – 1.0` | Too high → same face regardless of prompt |
| **Style (anime, photo, paint)** | `0.4 – 0.8` | Subtler is better; style at 1.0 often overpowers content |
| **Concept (specific object/setting)** | `0.6 – 0.9` | Depends how strong the training signal was |
| **Detail / quality / sharpness** | `0.3 – 0.6` | Quality LoRAs are amplifiers; high strength = oversharpened |
| **Motion / camera move** | `0.5 – 0.8` | Stacks with prompt verbs, easy to overdo |

#### 3. The stacking math: keep the sum sane

When multiple LoRAs modify the *same* weights, their effects approximately
add. Practical heuristics:

- **Same-category sum ≤ 1.5** — e.g., two IC-LoRAs together at 1.0 + 1.0 = 2.0
  competes; drop one to 0.85 or 0.5
- **Cross-category stacks** (identity + style + motion) interfere less, so
  total can go higher
- **4 LoRAs all at 1.0** is almost always too much — output looks washed out,
  burnt, or motion-broken

Worked example for the manifest above:

```
ic-lora-portrait-wrap   1.00   (IC-LoRA #1, primary anchor)
ic-lora-temporal-anchor 0.85   (IC-LoRA #2, damped because both are temporal)
style_anime             0.60   (style, subtle so it doesn't overpower content)
                        ─────
                  sum = 2.45   (high but spread across categories — OK to start)
```

If output looks burnt, drop the style first (`0.60` → `0.40`). If continuity
is loose, raise the IC-LoRAs in `0.05` increments.

#### 4. The empirical A/B sweep

For an unknown LoRA: render the same prompt + seed at strength
`[0.0, 0.4, 0.7, 1.0, 1.3]`. Pick the highest value where the effect is
clearly visible *but* the output doesn't degrade (faces don't merge, motion
doesn't break, no sharpening artifacts). Five renders × ~3 min = 15 min to
characterize a LoRA — worth it for production reuse.

---

## Generating

The Generate tab fields map 1:1 to LTX-2's `ICLoraPipeline.__call__`:

| UI field | Pipeline kwarg | Notes |
|---|---|---|
| Prompt | `prompt` | See *Writing prompts* below |
| Reference images | `images=[(path, 0, strength, 33), ...]` | Identity portraits, one per character |
| Reference videos | `video_conditioning=[(path, strength), ...]` | IC-LoRA temporal anchoring |
| Duration (s) | derived → `num_frames = round(duration * fps)`, snapped to `8k+1` | LTX-2 latent VAE requirement |
| Trim head (s) | post-render PyAV trim | Drops settle-in frames |
| Motion intensity | passed to `MOTION_HOOK` | No-op by default — override in code if you have proprietary tuning |
| FPS | `frame_rate` | Default 24 |
| Width / Height | `width` / `height` | Must be divisible by 64 |
| Seed | `seed` | |
| Skip Stage 2 | `skip_stage_2` | Half-res output, faster |

---

## Writing prompts

LTX-2.3 (and the IC-LoRA pipeline specifically) produces best results when
prompts follow a **structured screenplay format** in three blocks. The
production drama script that drives this app uses Chinese, but the structure
works in English too.

### The structure

```
[Scene] environment + time of day + lighting + atmosphere + key props

[Characters] character name: physical description, clothing, distinguishing
features, current emotional state. One block per character that appears in
this shot.

[Shot and action] camera framing → opening state → sequenced actions →
emotional beats. Then trailing technical specs (lens, lighting, color tone).
```

### A worked example (with annotations)

```
[场景] 古风皇宫御花园桃花径，午后金色阳光透过盛开桃花斜射，
       粉色花瓣随风飘落，朱红宫墙翠竹环绕。
       └─ scene: ancient palace garden, peach blossom path
       └─ light: afternoon golden sunlight through blossoms
       └─ atmosphere: pink petals drifting, red walls + bamboo

[角色] 沈月华：年轻女子，长黑发半扎绿玉簪，鬓边一朵小白花，
       柔和圆润大眼，肤色白皙，气质温婉。身穿浅蓝色丝绸汉服宫装，
       白色云鹤刺绣，宽袖长摆，腰间系层叠丝带玉佩。
       └─ character: Shen Yuehua
       └─ identity anchors: long black hair, jade hairpin, blue silk hanfu
       └─ aligned with the reference portrait the model conditions on

[镜头与情节] 中景跟随。开场镜头沈月华已经在花径上行走，
       └─ camera: medium tracking shot
       └─ opening state: "she is ALREADY walking" — preserves continuity from prior shot
       宽袖随步伐摆动，目光柔和。她驻足低头，目光锁定路边石阶上一枚翠绿玉佩，
       蹲身伸出右手将其拾起，凝视手心玉佩，眉间微蹙又含一丝惊喜。
       └─ sequenced micro-actions: walk → stop → look down → lock onto jade
       └─ → squat → extend right hand → pick up → gaze at palm → micro-expression

电影级布光，浅景深虚化，35mm 中景，温暖色调。
       └─ technical: cinematic lighting, shallow DOF, 35mm medium, warm tone
```

### Why this works

- **`[场景]` first** anchors the diffusion model on environment before
  identity. Output is more stable when the scene is established before
  characters are introduced.
- **`[角色]` repeats the identity anchors** described in the reference image.
  This redundancy (image + text) reduces character drift across long
  generations.
- **`开场镜头X已...` ("opening shot, X is already…")** preserves continuity
  when chaining shots. Without it, the model re-establishes the character's
  pose from scratch.
- **Sequenced micro-actions** — break complex movement into 4–6 ordered verbs.
  The model handles each verb well but struggles with vague compound actions
  like "walks elegantly while gracefully picking up the jade."
- **Emotional micro-expressions** at the end (e.g. "slight frown mixed with a
  hint of surprise") give the model a clear final state to land on.
- **No dialogue.** LTX-2 cannot reliably render speech-synchronized motion.
  Describe what characters *do*, not what they *say*.

### Continuity across shots (the v6 trick)

To chain shot B from shot A:

1. Render shot A normally (set `Trim head` to 0).
2. Extract the **last ~0.5s** of A (12 frames at 24fps) as a short clip.
3. Render shot B with that 12-frame clip as a **Reference video** at strength
   `0.7`, and set `Trim head` to `0.5s`.
4. Open the prompt for shot B with `开场镜头X已...` to verbally match the
   final state of shot A.

Why short tail clips: a 5-second reference video at strength 0.5 makes the
model *replay* the prior scene for the first ~2 seconds. A 12-frame tail at
0.7 anchors only the starting pose; the rest is new action.

The Reference video tooltip in the UI summarizes this — hover the **Strength**
header.

### Hard consistency anchors (when something keeps breaking)

If the model drops/breaks an important prop (the classic example: a teacup
shattering when it shouldn't), add explicit negation at the end of the shot
block:

```
茶盏始终牢牢握在沈月华手中未碎。
沈月华全程保持端坐姿态，茶盏在她手中不掉落不破碎。
```

These read as "the teacup is firmly held throughout, doesn't break" and
"throughout the shot she remains seated, the teacup doesn't fall or break."
The repetition + specificity is intentional — the model attends to props
described with state verbs ("held", "doesn't fall").

### Motion intensity ↔ prompt verbs

| Motion intensity | Typical verbs in shot block |
|---|---|
| `static` | sits, stands, gazes, holds, watches |
| `slow` | walks, turns, raises, extends, bows |
| `medium` | strides, reaches, steps, swings, kneels |
| `fast` | rushes, swings, lunges, slams, sprints |

This control is a hint — your real motion logic should be encoded in the
prompt. If you have proprietary motion tuning, drop it into
`server/iclora_runtime.py` → `MOTION_HOOK`.

---

## API

| Endpoint | Purpose |
|---|---|
| `GET /api/config` | Current settings + validation problems |
| `POST /api/config` | Save settings (partial merge) |
| `GET /api/gpu` | Live torch GPU probe (CUDA / MPS / CPU detection, suggested dtype + offload) |
| `GET /api/health` | Config problems + GPU info |
| `POST /api/generate` | Submit a job (returns `{id, status}`) |
| `GET /api/jobs` | List jobs (newest first) |
| `GET /api/jobs/{id}` | Job detail (status, output_path, error, log_tail) |
| `GET /api/jobs/{id}/log?offset=N` | Incremental log polling |
| `GET /api/jobs/{id}/video` | Stream the resulting mp4 |
| `POST /api/jobs/{id}/cancel` | Cancel a queued/running job |
| `POST /api/upload` | Upload a reference image / video / LoRA, returns `{path}` |

The wire format for validation problems is structured `{code, field, path?}`
so language-neutral — the frontend translates to EN/中文.

---

## Architecture

```
Browser  ──HTTP──▶  FastAPI (uvicorn)  ─────┐
                                            │
                                            ▼
                                  server/inference.py
                                  (singleton pipeline + lock)
                                            │
                                            ▼
                                server/iclora_runtime.py
                                  (ShotRequest wrapper)
                                            │
                                            ▼
                                  ltx_pipelines.ic_lora.ICLoraPipeline
                                  (the real LTX-2.3 IC-LoRA pipeline)
                                            │
                                            ▼
                                  Output mp4 → outputs/<job_id>.mp4
                                  Trim head via PyAV if requested
```

One GPU = one job at a time (serialized via a threading lock). The pipeline
boots once on the first request and stays loaded; subsequent renders skip
the ~30s boot.

If your settings change in a way that affects the pipeline (different
checkpoint, different LoRA stack, different device), the next render will
rebuild it automatically.

---

## File layout

```
Window-Ltx/
├── server/
│   ├── main.py              # FastAPI app + endpoints
│   ├── settings.py          # settings.json load/save + validation
│   ├── jobs.py              # in-memory job tracker
│   ├── inference.py         # singleton pipeline, _run worker
│   ├── iclora_runtime.py    # ShotRequest wrapper around ltx_pipelines
│   └── gpu.py               # torch GPU probe
├── web/
│   ├── index.html           # Generate / Setup / Jobs / Status tabs
│   ├── app.js               # Vanilla JS + i18n (EN/中文)
│   └── style.css
├── ltx-2/                   # cloned Lightricks/LTX-2
├── outputs/                 # rendered mp4s (created on first run)
├── uploads/                 # uploaded reference images/videos/LoRAs
├── hf_cache/                # HuggingFace cache
├── settings.json            # generated by bootstrap_settings.py or UI
├── launcher.py              # port picker + uvicorn driver
├── bootstrap_settings.py    # populates settings.json after install
├── run.bat / run.ps1 / run.sh
└── (Pinokio entrypoints)
    ├── pinokio.js, install.js, torch.js, start.js, update.js, reset.js
```

---

## Troubleshooting

### "Pipeline boot failed: No module named 'ltx_pipelines'"

The LTX-2 source isn't on `sys.path`. Either:
- Verify `LTX-2 repo directory` in Setup points at a folder with
  `packages/ltx-pipelines/src/ltx_pipelines/`, or
- `pip install -e ltx-2/packages/ltx-core ltx-2/packages/ltx-pipelines`

### Port 7860 collision

`launcher.py` auto-picks the next free port from a candidate list. Watch the
console for `Window-Ltx → http://127.0.0.1:NNNN`. To force a port:
```
set WINDOWLTX_PORT=9000
```

### Long-paths error on Windows

LTX-2 model files and Gemma encoder paths can exceed `MAX_PATH=260`. Enable
long-path support (admin PowerShell, then reboot):
```
reg add "HKLM\SYSTEM\CurrentControlSet\Control\FileSystem" /v LongPathsEnabled /t REG_DWORD /d 1 /f
```

### CUDA OOM

Lower the offload mode in Setup: `none` → `partial` → `full`. Also try
`Skip Stage 2` on the Generate tab for half-resolution but ~4× faster output.

### Continuity drift between shots

Your reference video is probably too long. The proven recipe is:
- Reference video = last **12 frames** (0.5s @ 24fps) of the prior shot
- Strength = **0.7** (not 1.0 — that replays the prior scene)
- Trim head = **0.5s** (drops the settle-in frames after the anchor)
- Prompt opens with `开场镜头X已...` ("opening shot, X is already…")

This is the v6 fix in `drama_v6.py` and similar caller scripts.

### Model output is washed out / over-amplified

Likely cause: LoRA stack with strengths summing too high. Try halving each
strength in `lora-stack.json` or removing redundant style LoRAs.

---

## License

The Window-Ltx app code is under <your license here>. LTX-2 has its own
license — see `ltx-2/LICENSE`. Model weights are subject to Lightricks'
HuggingFace license terms.
