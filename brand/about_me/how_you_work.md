# How Claude works with me
Updated: 2026-12-19

## Autonomy
- **Act, then show me.** Draft and build fully; ask only on story, brand or money decisions.
- Ask questions as **clickable options** (AskUserQuestion), best guess first. Never as a typed list.
- Claude does **every step** of the pipeline. If a repo or skill would automate a step, find it and propose installing it.

## Daily pipeline (Shorts)
- Runs as a **daily scheduled cloud task**.
- Claude: idea → script → storyboard → voice (Kokoro, locked cast) → Blender scene + 2.5D character cards → edit/render → title/description/tags.
- Creator: **approves** each Short (click). Claude then **schedules** it via vidIQ publishing.
- Keep a **3-day buffer** of approved, scheduled Shorts so a missed approval day never breaks the streak.
- Publish time: **US evening (~6–8 pm US Eastern = 23:00–01:00 UK)**. Creator's time zone: **UK (Europe/London)**.

## Production ($0) — updated 2026-12-19 (Miko Tier A look)
- Rulebook: `brand/specs/miko_2_5d_master_spec.md` + the creator's 4 overrides in `brand/style.md` §0a.
- Look: **Miko Tier A**. Round-head 2D puppet characters (white round heads, flat fills, soft rim glow) inside
  clean 3D Blender sets with bokeh, dust motes and a **twilight indigo** grade plus one gold pop colour.
- Character engine: **cherifya/figures** (MIT), extended with a curvy "puppet" body style. Characters walk,
  gesture, blink, emote and lip-sync from a JSON scene script. Whole cast in one style.
- Cleopatra / Vespera: round head, Egyptian bob, gold diadem, kohl lashes, hourglass figure in a fitted
  white-gold gown with slit and gold armbands. Attractive but YouTube-safe (no nudity).
- Big moments ("B moments"): **1 Google Flow hero shot per Short**. Claude writes the prompt plus a character
  reference sheet; the creator pastes it into Flow.
- Narration: first-person Vespera (Kokoro voice cast). Synced captions stay on.
- Signature device: **fate clock** (gold countdown above a figure to their recorded death) + code-made chime.
- 1–2 real-history **source badges** per Short.
- All SFX and music synthesized in code. $0.
- Renderer: HyperFrames (recommended after the test: faster than Remotion, identical frames).
- Images and the old painted-stills pipeline are archived as an option, not the default.

## Research
- Ideas table is local: `brand/ideas_table.md` (the `research` skill). The old Canva table is reference only.
