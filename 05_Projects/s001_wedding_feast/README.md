# S001 — The Wedding Feast (Tier A look)

Round-head puppet characters in Blender twilight sets. $0, CPU only.

| Step | Command | Output |
|---|---|---|
| Voices (Kokoro) | `python 05_Projects/s001_wedding_feast/scripts/voices.py` | `public/audio/*.wav`, `data/timeline.json` |
| Lip-sync cues | Rhubarb, phonetic, `--dialogFile` per line | `data/vis_<line>.json` |
| Sets (Blender Eevee) | `python scripts/blender_sets.py [plates] [--fast]` | `public/plates/*.png` (~2–3 min each) |
| Cast sheet | `node scripts/sheet.js qa/sheet.png` | character reference |
| Shot list + page | `python scripts/build_short.py` | `data/shots.json`, `index.html` |
| Sound (all synthesized) | `python scripts/build_audio.py` | `public/audio/mix.wav` (-14 LUFS target) |
| Preview | `npx hyperframes snapshot -o qa/snap --at 5,20,40 .` | stills |
| Render | `npx hyperframes render -o renders/S001_tierA.mp4 .` | 1080×1920, 30 fps |

Code:
- `public/lib/figures.js` — cherifya/figures engine (MIT, © its authors), patched only to export its internals.
- `public/lib/puppet.js` — the Secretive History body style: curvy round-head puppets, kohl eyes, gowns, armour,
  lip-sync from Rhubarb cues, rim light, depth blur.
- `public/lib/stage.js` + `stage.css` — plate push, puppets, dust and bokeh, fate clock, tags, source badges, captions, end card.
- Cast looks live in `data/cast.json`.
