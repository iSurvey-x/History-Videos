# Asset Library

Every script line must follow:

```text
SPEAKER: words [place | who | action]
```

Scripts start with header lines:

```text
TITLE: Episode Title
FORMAT: short
```

Supported `FORMAT` values:
- `short` — 1080×1920 vertical (target ~1 minute, 30 fps)
- `long` — 1920×1080 landscape (target ~6 minutes, 30 fps)

Only the entries listed below are allowed. The pipeline validates every script against this library before rendering.

## Places

| ID | Description | Ambient SFX |
|---|---|---|
| `crypt` | Medieval stone vaulted crypt with flickering wall torches, flagstones, iron pillars, and drifting dust | `crypt-ambience.wav` |

## Characters (`SPEAKER` & `who`)

| ID | Speaker Name | Gemini Voice | Visual Description |
|---|---|---|---|
| `sage` | `SAGE` | `Charon` | Charcoal raven wearing a burgundy cape with gold trim and a gold crown medallion |
| `monk` | `MONK` | `Puck` | Small, round, nervous monk in a hooded brown wool robe with rope belt and tonsure |

## Actions

| ID | Description | Recommended Character(s) | SFX Cue |
|---|---|---|---|
| `push coffin` | Strains and heaves against a heavy wooden coffin with dust puffs, sweat drops, and subtle camera shake | `monk` | `coffin-scrape.wav` |
| `lean in` | Leans forward into frame with subtle billowing cape, tilted head, and camera push-in | `sage` | `whoosh.wav` |
| `title card` | Ornate gothic-history title card reveal with gold filigree over the framed character | `sage`, `monk` | `title-chime.wav` |

## CC0 Sound Effects (`assets/sfx/` -> `public/sfx/`)

All sound effects are procedurally synthesized in code via `assets/sfx/generate-sfx.mjs` and released under **CC0 1.0 Universal (Public Domain)**. You may also replace any `.wav` by placing your own CC0 file with the same name in `assets/sfx/`.

- `crypt-ambience.wav` — Low subterranean stone-hall drone & faint air draft
- `coffin-scrape.wav` — Heavy wood/stone drag and dull thud
- `whoosh.wav` — Soft cape/camera movement sweep
- `title-chime.wav` — Warm resonant bronze bell chord
- `raven-accent.wav` — Subtle raven caw harmonic texture for the title card entrance
