# S001 — The Wedding Feast (Tier A look)

Built to `brand/specs/miko_2_5d_master_spec.md` with the creator's overrides (`brand/style.md` §0a). $0, CPU only.

| Step | Command | Output |
|---|---|---|
| Voices (Kokoro + delivery tags) | `python 05_Projects/s001_wedding_feast/scripts/voices.py` (`TAGS=0` for plain) | `public/audio/*.wav`, `data/timeline.json` |
| Tag A/B | `python scripts/voice_tags.py ab` | `public/audio/ab_tags.wav` |
| Lip-sync cues | Rhubarb, phonetic, `--dialogFile` per line | `data/vis_<line>.json` |
| Sets (Blender Eevee, 3 parallax layers) | `python scripts/blender_sets.py [plates] [--fast]` | `public/plates/<plate>{,_mid,_fg}.png` (~10 min per plate) |
| Cast sheet | `node scripts/sheet.js qa/sheet.png` | character reference |
| Storyboard + page | `python scripts/build_short.py` | `data/storyboard.json` (spec schema), `data/shots.json`, `index.html` |
| QA gate | `python scripts/qa_gate.py` | `qa_frames/S01.png…`, `qa/qa_sheet.png` |
| Sound (all synthesized) | `python scripts/build_audio.py` | `public/audio/mix.wav` (-14 LUFS target) |
| Preview | `npx hyperframes snapshot -o qa/snap --at 5,20,40 .` | stills |
| Render | `npx hyperframes render -o renders/S001_tierA.mp4 .` | 1080×1920, 30 fps |

Code:
- `public/lib/figures.js` — cherifya/figures engine (MIT, © its authors), patched only to export its internals.
- `public/lib/puppet.js` — the Secretive History body style: curvy round-head puppets, kohl eyes, gowns, armour,
  lip-sync from Rhubarb cues, rim light, depth blur.
- `public/lib/stage.js` + `stage.css` — plate push, puppets, dust and bokeh, fate clock, tags, source badges, captions, end card.
- Cast looks live in `data/cast.json`.
