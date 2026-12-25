# History-Videos

Automated layered-SVG history video system rendered on GitHub Actions with **Remotion**, **ffmpeg**, and **Gemini 3.8 Flash TTS** (`SAGE` = `Charon`, `MONK` = `Puck`). No AI agent runs at render time, and no image generation is used.

## Rules & Requirements

- You supply all scripts under `scripts/`. The pipeline only reads them.
- Allowed places, characters, and actions are listed in [`LIBRARY.md`](LIBRARY.md).
- Repo secret required: `GEMINI_API_KEY`.
- Rendered MP4s are uploaded as GitHub Actions artifacts with `retention-days: 1`.
- Sound effects are CC0 1.0 Public Domain (synthesized via [`assets/sfx/generate-sfx.mjs`](assets/sfx/generate-sfx.mjs); place custom CC0 `.wav` overrides in `assets/sfx/`).

## Run Manually (Stage 1)

1. Open the **Actions** tab → **Render History Video** → **Run workflow**.
2. Keep or change `script_path` (defaults to `scripts/stage1-test.txt`).
3. Download the `history-video-mp4` artifact (kept for 1 day).