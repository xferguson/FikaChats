# FikaChats — Product & Build Plan

> Static plan. **No status here**: live status is in GitHub issues (`scripts/whats-next.sh`).
> Task definitions: `docs/tasks/`. Agent rules: `CLAUDE.md`.

## Vision

A backendless PWA for practising **spontaneous Swedish production** in realistic, replayable
situations: textbook chapter exercises ("order at a café") that the app can actually grade. The learner types
free-form Swedish and the app judges whether it **worked**, whether it was **right**, and offers native
models of what's **natural**.

It is also a build experiment: how far can pre-generated content plus a closed-world parser go at simulating a
conversation partner, with **no runtime AI**?

**Riskiest assumption (measured from slice 1):** can a closed-world parser accept the many _correct_
ways a learner phrases something, without frustrating false "Förlåt?" responses, while still catching real gender and
inflection errors? → `content/corpus/` + the parser coverage harness (T1.8).

## The learner

A native English speaker with a linguistics degree, roughly B1 German and A1–A2 Norwegian, speed-running Swedish
through Germanic transfer. Target: the B1–B2 "50 Swedish Coffee Breaks" exercises. Learns well from
examples and explicit grammar, and doesn't mind sounding clumsy. Weak spots: adapting known words to
unrehearsed situations, noun gender and definiteness under pressure, and idiomatic "Swedish way" phrasing.
**Not targeted:** pitch accent, raw vocabulary acquisition, Norwegian/Swedish separation drills.
The app does not replace Memrise, the grammar book, LingQ or the Coffee Breaks book.

## Product decisions

| Area             | Decision                                                                                               |
| ---------------- | ------------------------------------------------------------------------------------------------------ |
| Presentation     | Chat bubbles, phone first; desktop is a centered column                                                |
| Language support | Swedish only; tap a barista line for its English gloss; short English task brief                       |
| Input            | Free-form typing, `lang="sv"`, an å/ä/ö button row. No word banks                                      |
| Misses           | Escalating: "Förlåt?" → barista rephrases → English nudge (no answer given). Every miss is logged      |
| "I was right"    | "Det var rätt!" flag → localStorage → export screen (copy JSON/text into a GitHub issue)               |
| Grammar feedback | End of round only; errors by **word + type**, never by location (indirect corrective feedback)         |
| Round beats      | Greeting, menu questions, order, clarifying questions, out-of-stock twist, payment                     |
| Goals            | Constrained ("You have 80 kr: a hot drink and something sweet for you and a friend")                   |
| Seeds            | Seeded RNG; the seed is shown on results; retry-same reproduces the round exactly                      |
| Grading          | ① did it work (task outcome) ② was it right (closed-world grammar) ③ natural (model answers, ungraded) |
| Stars            | 1 = completed, 2 = completed with errors ≤ threshold, 3 = no errors. Mastery per scenario type         |
| Persistence      | localStorage from day one (versioned, validated)                                                       |
| Visual design    | Chosen by the user from 2–3 mockup directions (M1, needs approval)                                     |

## Technical decisions

- **Static PWA** on GitHub Pages (`/FikaChats/`): Vite + TypeScript (strict) + Preact + vite-plugin-pwa.
  Installable on iOS and Android, works offline, and shows an "Ny version finns — Uppdatera" prompt on new deploys.
- **No backend, no API keys, no runtime AI, no on-device models.** All Swedish content is pre-generated
  and verified at build time.
- **Content:** one JSON entry per file under `content/`, Zod-validated in CI, with `source` +
  `confidence`. Uncertain entries are excluded from rounds.
- **Parser:** normalise → tokenise → closed lexicon of every inflected form → intent/slot patterns
  (data) → agreement check. Total: never throws.
- **Architecture:** functional core (`parser`, `engine`, `grading`, `content`: pure and deterministic)
  with an imperative shell (`storage`, `pwa`, UI). Contracts in `src/**/types.ts`.
- **Testing:** red-green TDD. Vitest (unit/component, ≥90% coverage on the core) + Playwright (e2e on phone
  viewports). CI gate: lint → typecheck → unit + coverage → content validation → build → e2e.
- **Delivery:** every PR merges itself on green (squash auto-merge), except `needs-approval` tasks
  (mockups). Every merge to `main` deploys.

## Slices (tracer bullets: each ends live and playable)

| Slice | Outcome                                                 | Tasks                                     |
| ----- | ------------------------------------------------------- | ----------------------------------------- |
| 0     | Installable PWA splash, update prompt, settings, CI/CD  | (initial setup, done in the first commit) |
| 1     | **First playable café round** + parser coverage metrics | T1.1–T1.8, M1 ⛔                          |
| 2     | Was it right? Grammar errors, results, stars, flags     | T2.1–T2.6                                 |
| 3     | Real information-gap rounds (menu, goals, twists, Q&A)  | T3.1–T3.7                                 |
| 4     | Approved visual design + final icon                     | T4.1–T4.2                                 |
| 5     | Scenario picker, mastery, install hint                  | T5.1–T5.3                                 |
| 6     | Quality: stable e2e, pay totals, grading and parser     | T6.1–T6.5                                 |
| 7     | Self-verification of Swedish content (no native check)  | U1 (user action), T7.1                    |
| 8     | Text-to-speech play buttons                             | T8.1                                      |
| 9     | More scenarios: engine, realistic menu, bakery, lunch   | T9.1–T9.5                                 |

### Batches for slices 6–9

Run with "do batch N" (see CLAUDE.md §8). `U1` and `T9.5` need the user and are never claimed by agents.

| Batch | Contents                                                           | Waits on                       |
| ----- | ------------------------------------------------------------------ | ------------------------------ |
| 0     | U1: user allows Swedish reference hosts in the environment network | the user                       |
| 1     | T6.1, T6.3, T6.4, T8.1 in parallel; then T6.2 (needs T6.1)         | nothing                        |
| 2     | T7.1 self-verify uncertain and free-combination lines              | U1                             |
| 3     | T9.1 + T9.2 in parallel; then T9.3 + T9.4 in parallel              | U1, batch 1 (T6.1, T6.2, T6.4) |
| 4     | T6.5 QA playthrough of the production build                        | batches 1–3                    |
| 5     | T9.5 planning session with the user (interactive, no sub-agents)   | the user                       |

### Dependency graph

```
T1.1 ─┐
T1.2 ─┼──────────────► T1.7 (first playable) ─┬─► T2.2 ─┬─► T2.6
T1.3 ─┤                                       │         ├─► T3.5
T1.5 ─┤                                       │         └─► T5.2 ◄─ T1.6
T1.6 ─┘                                       ├─► T2.3
                                              ├─► T2.4
                                              ├─► T5.1 ─► T5.3
                                              └─► T4.1 ◄─ M1 ⛔ ─► T4.2
T1.2 + T1.3 + T1.4 ─► T1.8 (parser coverage)
T1.2 ─► T2.1 ─► T2.6
T1.3 ─► T2.5
T1.1 + T1.3 ─► T3.1 ─┬─► T3.2 ─┬─► T3.6
                     ├─► T3.3 ─┤     (T3.3 also needs T1.2)
                     └─► T3.4 ─┴─► T3.7
```

The first parallel batch (no dependencies): **T1.1, T1.2, T1.3, T1.4, T1.5, T1.6, M1**.

## Backlog (no issues yet)

More scenarios (describe a picture, directions on a map, booking appointments, explaining a problem,
making plans, small talk), speech input, learner-curated accepted phrasings, links to grammar-book
chapters, exporting missed words for Memrise.
