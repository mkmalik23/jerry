# S001 test Short — the free ($0, CPU) Secretive History pipeline

Test of the daily Shorts pipeline on painted stills. The stills here were grabbed from the creator's earlier
Short (captions inpainted out); real runs use the creator's Google Flow stills from the asset library.

| Step | Command | Tool (free) |
|---|---|---|
| 1. Script | `01_Scripts/S001_wedding_feast_part1.md` + `data/script.json` | — |
| 2. Voices | `python3 scripts/voices.py` → `public/audio/L*.wav`, `data/timeline.json` | Kokoro-82M ONNX, locked cast (`brand/voice_cast.json`) |
| 3. Stills | `python3 scripts/clean_captions.py src.png=public/stills/name.png` (only for frames grabbed from a video) | OpenCV inpaint |
| 4. Depth | `python3 scripts/depth_midas.py public/stills/*.png` | MiDaS v2.1 small ONNX (`tools/models/midas/`) |
| 5. Shots, captions, lip-sync | `python3 scripts/build_shots.py` → `data/shots.json` | Rhubarb Lip Sync 1.14 Linux (`tools/rhubarb/`) |
| 6. Audio mix | `python3 scripts/build_audio.py` → `public/audio/mix.wav` (-14 LUFS, -1.5 dBTP) | ffmpeg |
| 7a. Edit: HyperFrames | `python3 scripts/build_hyperframes.py && npx hyperframes@0.10.31 render -o renders/S001_hyperframes.mp4` | HyperFrames + GSAP |
| 7b. Edit: Remotion | `cd remotion && npm run render` | Remotion 4 |

Both edits draw the picture with the same renderer, `public/lib/shortgl.js` (WebGL2): depth-parallax camera
(from the still-to-film skill), viseme jaw-drop lip-sync, blinks, breathing, torch flicker, drifting smoke, grade.

Optional: `scripts/blender_set.py` builds a procedural 3D banquet hall (Cycles CPU, ~10 min per plate). It does not
match the painted look, so it is kept only for CG inserts.

Gaps: no Alexander/Attalus/Pausanias stills yet (courtiers stand in); captions are timed by character share, not a
forced aligner; lip-sync is a jaw-drop warp, not drawn mouth shapes.
