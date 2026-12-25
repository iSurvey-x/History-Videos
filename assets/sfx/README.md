# CC0 Sound Effects

All generated `.wav` files produced by `generate-sfx.mjs` are synthesized deterministically from scratch in pure Node.js and dedicated to the public domain under **CC0 1.0 Universal**.

To override any effect with another CC0 sound effect, place a `.wav` file with the matching filename directly in `assets/sfx/`. The build script will copy your custom file to `public/sfx/` instead of regenerating it.

| Filename | Purpose |
|---|---|
| `crypt-ambience.wav` | Low subterranean stone-hall drone & faint air draft (loopable bed) |
| `coffin-scrape.wav` | Heavy wood-on-stone scrape with dull thud (`push coffin`) |
| `whoosh.wav` | Smooth cape/camera sweep (`lean in`) |
| `title-chime.wav` | Warm resonant medieval bronze bell chord (`title card`) |
| `raven-accent.wav` | Subtle stylized raven flutter/harmonic cue |
