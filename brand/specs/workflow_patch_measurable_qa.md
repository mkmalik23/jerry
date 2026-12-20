# Workflow upgrade patch — measurable QA, word-locked cameras, pacing audit (locked 2026-12-19)

Applies to every Short. Never fix by taste: write a script that measures the defect,
change the parameter, re-measure until the metric passes.

## 1. Measurable QA gate (before every final render) — `scripts/qa_metrics.py`
1. Head aspect: retired 2026-12-20 with the stickman look (lifelike faces are checked by eye against the reference portrait).
2. Rim light: light-side edge band ≥ 1.20× the adjacent luminance (fail < 1.15×); glow bleed ≤ 4 px outside the outline.
3. Foot-lock and prop pinning: planted feet and floor props drift < 1 px against the floor plane through pans and zooms.
4. 1 fps contact sheet `qa_frames/contact_sheet_1fps.png`; flag any 3+ s stretch where the picture stops advancing while words play.

## 2. Word-locked camera briefs
For every continuous move, reveal or action beat: Start / Track / Word landmarks, timed from `words.json`
(`[{"w": "word", "s": 0.12, "e": 0.34}]`). Written to `data/camera_briefs.md` and drives the camera keys.

## 3. Pacing
Never time-stretch or speed up voice audio in post. If a Short runs long, cut words and re-voice.
(House voice is Kokoro; its speed parameter is set at synthesis, which is allowed.)

## 4. 8-beat structure (optional template)
Crazy action, stakes, doubter, smarter rival, escalation, turning point, everyday analogy, callback + CTA.
Vespera's first-person narration still applies (style.md §0a).

## 5. Loop
Script, voice, words.json → storyboard + camera briefs → render the hardest shot, pass the 4 checks →
full draft + 1 fps sheet → fix stalls/failures, re-verify → final MP4.
