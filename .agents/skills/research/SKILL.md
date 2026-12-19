---
name: research
description: Save YouTube (or Shorts/Reels/TikTok) links as rows in the creator's local ideas table (brand/ideas_table.md) with stats, outlier score, why it works and an idea for Secretive History. Use when the creator pastes links and says "save this", "add to my ideas", "research these", or asks what's in the ideas table. Full one-video breakdowns go to `analyse`.
---

# Research: links → rows in the local ideas table

Table: `brand/ideas_table.md` (markdown, tracked in git). The old Canva table in `brand/ideas_doc.md` is reference only; never write to it.

## Steps (per link)
1. **Skip duplicates**: if the link (or video id) is already in the table, say so and stop for that link.
2. **Numbers**: `python tools/yt.py video <url>` for title, channel, views, length, date. *(needs `YOUTUBE_API_KEY` in `tools/.env`; without it, leave numbers blank and say so)*
3. **Outlier score**: `python tools/yt.py channel <channel> --days 90 --shorts` (or `--long`) and take this video's views ÷ the channel median, shown as `4.2x`.
4. **Look at it**: for Shorts, `python tools/yt.py watch <url> --every 1`; read the contact sheets and transcript in `research/<id>/` (stays local, gitignored). For long videos, the transcript plus the first 60 s of frames is enough here.
5. **Thumbnail** (long-form only): `python tools/thumbs.py <url>`; saved under `research/thumbnails/`.
6. **Add one row** at the bottom, numbering `#` in sequence:
   | # | Saved | Link | Title | Channel | Views | Outlier | Type | Why it works | Idea for us | Analysis |
   - **Saved**: today's date (YYYY-MM-DD). **Type**: `Short` or `Long`.
   - **Why it works**: one line: hook + format + emotion (e.g. "cold-open betrayal, 1.5 s cuts, queen POV").
   - **Idea for us**: one line in Secretive History terms: a standalone ancient-royal-secret Short or a beat for the Vespera / Philip II serial. Check `brand/about_me/` first.
   - **Analysis**: blank until `analyse` runs, then a link to `brand/analyses/<id>.md`.
7. Commit the table change.

## Reply
A short list: each new row's title, views, outlier score and the idea for us. End with a clickable question offering `analyse` on the strongest one.

## Rules
- Never invent numbers; blank + reason beats a guess.
- Ideas and structure can be borrowed. Wording and clips can't.
- Downloads are for private analysis only and never get committed.
