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

## Production ($0) — updated 2026-12-19
- Look: **2D painted anime illustration** (inspiration: the creator's own earlier Short), not 3D CG.
- Images: the creator's **Google Flow stills** (characters + sets). Claude animates them for free on CPU:
  MiDaS depth → depth-parallax camera moves, Rhubarb lip-sync (jaw warp), blinks, breathing, torch flicker, smoke.
- Characters don't walk or gesture (that needs a GPU or paid AI video). Revisit when the channel earns.
- Blender is kept only for optional CG inserts; it doesn't match the painted look.
- Images live on the creator's computer. On the **first Remote Control connection**, copy the library into a tracked repo folder (compressed) so daily runs never depend on the computer again.
- Renderer for the final edit (Remotion vs HyperFrames): **render one test Short in each; creator picks.**

## Research
- Ideas table is local: `brand/ideas_table.md` (the `research` skill). The old Canva table is reference only.
