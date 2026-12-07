---
id: M1
title: Mockups — 2–3 visual directions for chat round, results, picker + icon concepts
slice: 1
depends: []
labels: [mockup, needs-approval]
---

## Goal

Give the user 2–3 distinct visual directions to choose from (e.g. warm fika / clean Scandi minimal /
playful), each covering:

1. Chat round in progress (task brief, menu card, barista and learner bubbles, gloss shown, composer with å/ä/ö row).
2. Results screen (task success, stars, errors listed by word and type, e.g. "gender: bulle", seed, Retry same / New round, Model answers locked or unlocked).
3. Scenario picker or home screen (one café card plus "coming soon" placeholders, mastery indicator).
4. App icon concept for that direction (shown at 180 / 192 / 512 and as maskable).

## Acceptance

- Self-contained HTML under `mockups/M1/<direction>/*.html` plus `mockups/M1/index.html` linking all of them, phone width.
- Every file is sent to the user with `SendUserFile` (`display: "render"`) — CLAUDE.md §6.
- **needs-approval:** draft PR, issue labelled `awaiting-approval`; merge only after the user picks a direction and says it's approved. Record the chosen direction in `mockups/M1/DECISION.md` in the same PR.

## Owns

- `mockups/M1/**`
