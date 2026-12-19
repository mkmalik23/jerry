---
name: grilling
description: Grill the user relentlessly about a plan, decision, or idea. Use when the user wants to stress-test their thinking, or uses any 'grill' trigger phrases.
---

<!-- Source: github.com/mattpocock/skills (skills/productivity/grilling), adapted: rounds are asked as clickable options. -->

Interview the user relentlessly until you reach a shared understanding. Map this as a **design tree**: every decision branches into the decisions that hang off it.

Work the tree in **rounds**. The **frontier** is every decision whose prerequisites are already settled: the questions you can ask _now_ without guessing at answers you haven't heard yet. Ask the whole frontier in one round, then wait for the user's answers before the next round.

## Ask with clickable options (this workspace's rule)

The creator answers by clicking, not typing. Ask every round with the `AskUserQuestion` tool:

- Up to 4 questions per call. A frontier larger than 4 goes out as several calls in a row, all within the same round.
- Each question gets 2–4 options. Put your recommended answer first and end its label with "(Recommended)". Use the option description for the trade-off in one line.
- Keep the short `header` chip meaningful (e.g. "Niche", "Upload pace").
- Use `multiSelect: true` only when choices can genuinely combine.
- The user can always pick "Other" and type, so never add your own "Other" option.
- Make each question stand alone: the user may see only the dialog.

Only if `AskUserQuestion` is unavailable, fall back to text in this format, worded so "yes" accepts your recommendation:

```
❓ **Q1** - **<question title>**: <question body, including the choices>

➡️ <your recommended answer>
```

## Rules

Each round the user answers reshapes the tree: settled decisions push the frontier outward and unblock questions that depended on them. Recompute the frontier and ask the next round. A question whose answer depends on another question still open in this round belongs to a _later_ round, not this one.

Finding _facts_ is your job, never the user's. When a frontier question needs a fact from the environment (files, tools, channel data), look it up yourself (or dispatch a sub-agent); don't ask the user for anything you could look up. The _decisions_ are the user's: put each to them and wait. Never answer your own decisions.

The session is done when the frontier is empty: every branch of the design tree visited, every fact looked up, nothing left silently assumed. Then summarise what was agreed and ask (as a clickable question) whether you've reached a shared understanding. Do not act on it until the user confirms.
