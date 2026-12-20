# Visual, Acting & Editing Style Rules (`Secretive History`)

## 0. CURRENT LOCK — 2026-12-20: LIFELIKE characters
The stickman / round-head puppet look (Miko Tier A, the 2.5D master spec, the figures skill, thumbnail-style puppets)
was **deleted permanently by the creator on 2026-12-20**. Never bring it back or suggest it.
- **Characters:** lifelike, AI-generated photoreal people (Google Flow / Imagen). One locked reference portrait per character;
  every later image or clip is made from that reference so the face never drifts.
- **Cleopatra / Vespera:** attractive, curvy, regal; revealing but YouTube advertiser-safe (no nudity).
- **Men:** warriors may wear the one-shoulder exomis (bare shoulder, arms and part of the chest), as Greek soldiers did.
- **Sets:** lifelike candlelit palaces and halls, warm practical light, shallow depth of field.

## 0a. Creator decisions that still stand (2026-12-19)
1. **Narration:** first-person Vespera (Cleopatra) "I", not second-person "you".
2. **Captions:** calm: one whole phrase at a time, no word-by-word highlight, inside the safe zone.
3. **Voice engine:** Kokoro, with delivery tags (`[pause=0.4]`, `[slow]`, `[soft]`, `[strong]`) at synthesis speed. Never time-stretch audio in post.
4. **Format:** 1080×1920, 30 fps, 60–90 s Shorts. Flash-forward hook, 3–5 s shots, no dead air.
5. **Text and sound:** fate clock, 1–2 source badges, name tag on first appearance; synthesized SFX and music; -14 LUFS.

## 0b. WORKFLOW PATCH — 2026-12-19
Measured QA, word-locked camera briefs, 1 fps pacing audit: `brand/specs/workflow_patch_measurable_qa.md`.
Word timings stay on Rhubarb voiced spans until Whisper's model host (huggingface.co) is allowed.

---
_Older lock below (2026-12-16), kept for reference._


**Locked Date:** 2026-12-16  
**Reference Benchmark:** `Vanta-Drama` (`3l8S-vJTo1k`)

## 1. Visual Style Lock (Upcoming Episodes)
- **Art Direction:** **Semi-Realistic 3D / 2.5D CG Anime Style** (matching `Vanta-Drama` `3l8S-vJTo1k`: detailed facial rendering, warm candlelit palace gold/crimson/obsidian contrast, crisp hair & silk cloth physics, dramatic rim lighting).
- **Render Engine:** **HyperFrames** (`1920×1080`, `30 fps`, deterministic HTML/GSAP timeline -> MP4).
- **Episode Format:** **6–10 minute standalone YouTube episodes** structured cleanly so multiple episodes can compile into a full-season movie.

## 2. Lip-Sync & Character Acting (Free Hybrid Pipeline)
1. **Hero & Action Plates (Google Flow):** Generate key `.mp4` motion/acting shots in Google Flow (palace entrances, banquet clash, dagger strike, cloak/hair movement).
2. **Lip-Synced Speaking Shots:** Run **Rhubarb Lip Sync** (`tools/rhubarb/.../rhubarb.exe`) on every Kokoro `.wav` dialogue file to extract 9-shape phoneme visemes (`A–H, X`) + test **Wav2Lip-ONNX** on close-up portraits inside HyperFrames.
3. **Vespera Aura Rule:** Only **Cleopatra VII / Vespera** carries a subtle royal gold/amethyst energy aura; all supporting characters have zero aura.

## 3. Vanta-Drama Editing & Pacing Rules
- **Cold Open (0:00–0:40):** In-media-res climax confrontation hook, then rewind *"X Hours / Days Earlier"* (`one hour earlier` style) to reveal how Cleopatra engineered or survived it.
- **Cut Rhythm:** **1.5–3.0s per shot** using **Shot-Reverse-Shot** (Speaker MCU -> Listener Reaction CU -> Over-the-Shoulder -> Tactile Macro Insert like hand on goblet, silk hem, or dagger hilt). Zero static 8-second slideshows.
- **Voice Structure:** **1st-person Cleopatra internal monologue** carries exposition & inner strategy; **distinct locked Kokoro voices** speak public court dialogue (`brand/voice_cast.json`). Zero multi-second dead air.
- **On-Screen Typography:**
  - **Subtitles:** Clean **single-line bottom captions** (`4–10 words`, white sans-serif with subtle drop shadow, active-word/phrase synced—no giant boxes).
  - **Character Entrance Tags:** Minimalist vertical or corner nameplate **only on a character's first close-up** in an episode.

## 4. Production Team Roles & Installed Skills
| Role | Primary Skills |
|---|---|
| Showrunner & Story Bible | `story-bible`, `short-drama-assets`, `brand-guidelines` |
| Scriptwriter & Hook Architect | `script`, `hook-machine`, `short-drama-write` |
| Film Director & Storyboarder | `shot-director`, `short-drama-storyboard`, `rea-video` |
| Visual & Lip-Sync Producer | `short-drama-image-prompts`, `short-drama-video-prompts`, `still-to-film`, `cartoon-from-design` |
| Voice & Sound Director | `video-talkcraft`, `media-use` |
| Editor & QA Verifier | `hyperframes`, `short-drama-edit`, `short-drama-review` |
