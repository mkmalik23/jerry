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

## Measured QA loop (workflow patch, 2026-12-19)
| Step | Command | Output |
|---|---|---|
| Floor masks (Workbench, seconds) | `python scripts/blender_sets.py --floormask` then split into `<plate>_floor.png` | floor layer moves 1:1 with the cast |
| Words + camera briefs | `python scripts/build_short.py` | `data/words.json`, `data/camera_briefs.md` |
| Capture QA frames | `NODE_PATH=$(npm root -g) node scripts/qa_capture.js [t0 t1]` | `qa/cap/` |
| Measure (fails on any violation) | `python scripts/qa_metrics.py` | `qa/qa_report.md`, `qa_frames/contact_sheet_1fps.png` |
| Test one shot | `NODE_PATH=$(npm root -g) node scripts/render_shot.js t0 t1 out.mp4` | 720p clip with audio |

| Final audio | `ffmpeg -i renders/S001_v3.mp4 -i public/audio/mix.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -shortest renders/S001_v3_final.mp4` | HyperFrames lifts audio ~3 dB; remux keeps the -14.9 LUFS mix |
