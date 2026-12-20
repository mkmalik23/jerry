# Visual, Acting & Editing Style Rules (`Secretive History`)

## 0c. THUMBNAIL STYLE CHARACTERS — 2026-12-19 (test, awaiting the creator's approval)
Creator asked for characters like Miko's thumbnails (style only; our own cast, never his mascot). Puppets v3: bold outline,
base + shadow + gloss shading, big glossy almond eyes with heavy lids, toothy mouths, cartoon fists, anime FX
(anger vein, sweat drop, blush). Thumbnails: painted Flow/Imagen prompt per Short (see the script file).
Bodies (creator, 2026-12-20): drawn muscles on men (shoulder caps, biceps, forearms, thighs, calves, V-taper torso);
warriors wear the one-shoulder exomis (bare shoulder and chest with pec and ab lines); older men robed with lighter muscles;
women curvier but advertiser-friendly; the gown has a real slit with the whole leg behind it.

## 0b. WORKFLOW PATCH — 2026-12-19
Measured QA, word-locked camera briefs, 1 fps pacing audit: `brand/specs/workflow_patch_measurable_qa.md`.
Word timings stay on Rhubarb voiced spans until Whisper's model host (huggingface.co) is allowed.
Locked by measurement on S001 (2026-12-19):
- Rim light is a crisp gold band (silhouette dilated 2.0 px, 0.4 px soft, rgba(244,180,41,.6)), not a Gaussian glow. Measured 1.23x min, bleed 2.8 px.
- Floor + floor props move 1:1 with the cast; only walls, windows and ceiling get the 0.5x parallax. All layers share one transform origin.
- Cast feet never hop or jitter; squash pivots on the feet; the head oval is never squashed or turn-scaled (aspect 1.06-1.07).
- A foot counts as planted once the pose spring is within 0.5% of rest (3.32 x the transition time).

## 0a. MASTER SPEC — 2026-12-19 (overrides section 0 where they conflict)
Full spec: `brand/specs/miko_2_5d_master_spec.md`. Followed as written **except these four creator overrides**:
1. **Narration:** first-person Vespera (Cleopatra) "I", not second-person "you".
2. **Captions:** kept, but calm: one whole phrase at a time, no word-by-word highlight, smaller, inside the safe zone.
3. **Cleopatra:** keeps a curvy hourglass figure and slit gold gown, drawn in the spec style (outlines, flat fills, capsule limbs). Other women follow the spec's near-identical bodies.
4. **Voice engine:** Kokoro (not Chatterbox). Script lines may carry delivery tags (`[pause=0.4]`, `[slow]…[/slow]`, `[soft]…[/soft]`, `[strong]…[/strong]`); the creator judges an A/B before tags are locked.
Lip-sync and word timing stay on Rhubarb voiced spans unless Whisper models become reachable.

## 0. CURRENT LOCK — 2026-12-19: Miko Tier A (overrides sections 1–4 below where they conflict)
- **Reference:** Miko channel (videos D6KvIriFvXQ, MGZdDZyQUGg = Tier A; i6uMvou3VYI, JjM6StimdM4 = Tier B anime moments).
- **Characters:** round white heads, simple dot/lash eyes, flat-fill curvy bodies, soft rim light. Engine: figures (MIT) + puppet style.
- **Sets:** clean low-texture 3D (Blender), shallow depth of field, bokeh, floating dust, warm practical lights.
- **Palette:** twilight indigo/navy base, warm amber practicals, **one signature gold** for Cleopatra, the fate clock and badges.
- **Edit:** flash-forward hook (0–3 s), 3–5 s shots, slow push-ins, whip/dip cuts, no dead air.
- **Voice:** first-person Vespera monologue; court voices from `voice_cast.json`.
- **Text:** synced captions (3–5 words), fate clock, 1–2 source badges ("Plutarch, Life of Alexander 9"), name tag on first appearance.
- **Sound:** synthesized room tone, low drone, signature fate-clock chime, whooshes on cuts, soft hits. -14 LUFS.
- **B moment:** one Google Flow hero shot per Short, prompted from the character reference sheet.
- **Format:** 1080×1920, 30 fps, 60–90 s.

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
