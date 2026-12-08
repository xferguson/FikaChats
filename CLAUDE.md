# FikaChats — Agent Guide

These rules apply to every agent and sub-agent working in this repo. They override default
habits (including any default to open PRs as drafts). If something here conflicts with a direct
instruction from the user in chat, the user wins.

Product and plan: `docs/PLAN.md`. Task definitions: `docs/tasks/`. **Live status: GitHub issues only.**

---

## 1. Git workflow

- **Session start:** the SessionStart hook (`.claude/hooks/sync-main.sh`) fast-forwards local `main`
  to `origin/main`. If it reported a problem, run `git fetch origin main && git branch -f main origin/main`
  (or `git merge --ff-only origin/main` when on main) before anything else.
- **Never commit to `main`.** Every change goes through a branch and a PR. Branch from fresh main:
  `git switch -c task/<issue#>-<short-slug> origin/main`.
- Before pushing, bring in the latest main: `git fetch origin main && git merge origin/main`. Never
  force-push, never rewrite shared history.
- Commit messages: Conventional Commits (`test:`, `feat:`, `fix:`, `refactor:`, `docs:`, `chore:`,
  `content:`).

## 2. Pull requests & merging

- Open PRs **ready for review, not draft**. If a tool creates it as draft, immediately mark it ready
  (`gh api -X POST repos/xferguson/FikaChats/pulls/<N>/ccr/ready_for_review`, or
  `gh pr ready <N>` where available).
- Body follows `.github/pull_request_template.md` and contains `Closes #<issue>`.
- **Enable auto-merge (squash) right after opening.** Once CI (`ci` check) and the build pass, the
  PR merges **without user approval**:
  - Cloud sessions: `gh api -X PUT repos/xferguson/FikaChats/pulls/<N>/ccr/auto_merge -f merge_method=squash`
  - Elsewhere: `gh pr merge <N> --auto --squash`
  - If auto-merge is unavailable, wait for green checks and merge with
    `gh api -X PUT repos/xferguson/FikaChats/pulls/<N>/merge -f merge_method=squash`.
- If CI fails: fix it on the same branch and push. **Never** skip, disable or weaken a test or a
  coverage threshold to get green.
- If the PR falls behind main or conflicts: merge `origin/main` into the branch, re-run `npm run ci`,
  push.

### Approval gate (the only exception)

A PR needs the user's approval **only** if its issue carries the `needs-approval` label.

- **All mockups** need approval.
- Anything else needs approval only if the user or a planning session put `needs-approval` on it.
  **Agents never add `needs-approval` on their own judgement.** If you believe something should be
  approved, say so in chat and continue unless the user responds.
- For a `needs-approval` task: open the PR as **draft**, do **not** enable auto-merge, swap the
  issue label `in-progress` → `awaiting-approval`, and show the work to the user (see §6 for
  mockups). When the user says it's approved: mark the PR ready, enable auto-merge, and let it merge.
  If they ask for changes, push them to the same PR and show them again.

## 3. Red-green TDD (mandatory)

1. **Red:** write a failing test that captures the acceptance criterion. Run it, see it fail for the
   right reason. Commit: `test: <behaviour> (red)`.
2. **Green:** write the minimum code to pass. Commit: `feat: <behaviour> (green)`.
3. **Refactor:** clean up with tests green. Commit: `refactor: …` (optional).

Repeat per behaviour. The PR body lists the red→green commit pairs. Every task file in
`docs/tasks/` lists its acceptance tests, so write those first.

- Unit/component tests sit next to the code (`foo.ts` + `foo.test.ts`). E2E tests live in `e2e/`.
- Every slice-completing task adds or extends a Playwright e2e test that plays the new feature.
- Run `npm run ci` locally before pushing. It runs exactly what CI runs.

## 4. Technical standards

PRs that break these are not done.

- **Robustness first.** Validate at every boundary: Zod for content and anything read from storage,
  with versioned storage and migrations. Never crash on bad input: the parser is total and returns
  `not-understood` rather than throwing. The UI has explicit empty, error and loading states.
- **Functional core, imperative shell.** `src/parser`, `src/engine`, `src/grading`, `src/content`
  are **pure, deterministic TypeScript**: no DOM, no storage, no network, no `Date.now()` /
  `new Date()` / `Math.random()` (ESLint enforces this). Randomness is injected via the seeded RNG
  (`RngState`) and time is passed in as an argument. Side effects live only in thin adapters:
  `src/storage`, `src/pwa`, and UI event handlers.
- **Pure functions preferred, no hidden side effects.** Functions take data and return new data.
  Never mutate arguments. Use `readonly` types.
- **DRY.** One source of truth per fact. Swedish forms live **only** in `content/` (never retyped in
  code, patterns or tests; tests load fixtures or content). Extract a shared helper the second time
  something is duplicated, not the first.
- **SOLID.** Each module has one job. Extend through data and registries rather than growing
  `switch` statements (e.g. new intents are new pattern files, not parser code). Depend on the
  contracts in `src/engine/types.ts`, `src/parser/types.ts` and `src/storage/types.ts`, not on
  concrete modules. Keep interfaces small.
- **No mixing of paradigms.** Domain core: functional (immutable data and pure transforms, no
  classes). UI: Preact function components and hooks. An exception must be confined to one module
  and justified in a header comment.
- **Types:** `strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`. No `any`, no
  non-null `!` unless justified in a comment. Coverage ≥90% on the domain core (Vitest enforces it).
- Shared contracts (`src/**/types.ts`, `src/content/schema.ts`): prefer additive changes. A
  breaking change to a contract is a planning-level change, so call it out in the PR body.
- Accessibility: real buttons and labels, 44px touch targets, `lang="sv"` on Swedish text and
  inputs.

## 5. Swedish content accuracy

Content lives in `content/<kind>/…/<id>.json`, **one entry per file**, validated by
`src/content/schema.ts` (`npm run validate:content`).

- Verify every noun's gender and all inflected forms, and every adjective's forms, against **SAOL /
  svenska.se** (search the web). Put the URL or the check you made in `source`.
- Check that phrases and barista lines are idiomatic (svenska.se, SAOB, reputable corpora).
- **Never guess.** If you can't verify something, set `"confidence": "uncertain"` and explain in
  `notes`. Uncertain entries are excluded from rounds automatically. `npm run content:review` lists
  them for the user.
- Correctness matters more than volume.

## 6. Mockups

- Self-contained HTML files under `mockups/<task-id>/` with inline CSS, no build step, no
  external assets, sized for phones (375–430px wide).
- After pushing, **send every mockup file to the user with
  `SendUserFile` (`display: "render"`)** so they can open it directly in the Claude app. Also list
  the repo paths.
- Mockups always carry `needs-approval` (see §2).

## 7. Tracer bullets

Every slice ends **deployed and playable** at https://xferguson.github.io/FikaChats/. Prefer a thin
working path end to end over depth in one layer. If a task risks running long, ship the smallest
working increment first (behind sensible defaults) and leave follow-ups as new issues.

## 8. "What's next?" protocol

When the user says **"what's next"** (or similar):

1. Make sure `main` is fresh (§1), then run `scripts/whats-next.sh`. It reads live issue state.
2. Present the **READY** list as a proposed batch: as many independent tasks as can safely run in
   parallel (they don't share owned files; check the task files). Also mention what's
   **IN PROGRESS** (another session owns it, so don't propose it) and what's **AWAITING APPROVAL**.
3. When the user says go ("do this", "do it", …):
   - **Claim first:** for each issue, add the label `in-progress` and post a comment
     `Claimed by session <session link or id>`. Claiming before working is what stops a second
     session from picking the same task.
   - Spawn **one sub-agent per issue** (Agent tool, `isolation: "worktree"`). Give each one the
     issue number, its task file path, and the instruction to follow this CLAUDE.md end to end:
     branch, TDD, `npm run ci`, PR with `Closes #N`, auto-merge (or the approval gate), then report
     back with the PR URL and whether it merged.
   - Watch the PRs. When CI fails, fix it (or have the sub-agent fix it). When all have merged,
     run `scripts/whats-next.sh` again and offer the next batch.
4. Stale claims: an `in-progress` issue untouched for more than 24h with no open PR may be
   re-claimed. Comment that you are taking it over.
5. If a task turns out to need splitting or new work appears: create a new task file and issue
   (`scripts/sync-task-issues.mjs`) in its own small PR. Don't expand the current PR's scope.

### "Do batch N"

Tasks carry a `batch:N` label (and `batch:` in the task file). When the user says **"do batch N"**
(possibly several, e.g. "do batch 1 and batch 3"):

1. Refresh `main` (§1) and run `scripts/whats-next.sh`. Take every item tagged `[batch N]` in READY.
   Items tagged `[batch N]` under BLOCKED are waiting on dependencies: run them as a second wave as soon
   as their dependencies have merged (re-run the script after each merge).
2. Claim, spawn sub-agents (Sonnet, worktrees) and watch PRs exactly as in "What's next?" steps 3. Run at
   most four agents at once; the plan's 5-hour usage limit is real, so if agents report a rate limit, wait
   for the reset and resume them with SendMessage.
3. Items under **YOUR ACTION NEEDED** (label `user-action`) are never claimed by agents. If a batch's
   READY items are blocked by one, say which and stop; do not work around it.
4. When a batch is done, report merged PRs, numbers the tasks asked for, and anything that needs the user.

## 9. Avoiding merge conflicts (parallel agents and sessions)

- **No shared status files.** Status lives only in GitHub issue labels and state. Task files in
  `docs/tasks/` are definitions and are never edited to record progress.
- **Add files, don't edit lists.** Content, intent patterns, corpus entries and barista lines are
  one file per entry, discovered by directory (glob). Never create a central index that every task
  appends to.
- **Stay inside your task's owned files** (listed in its task file). If you must touch a shared
  file (contract types, `package.json`), keep the edit minimal and additive.
- `package.json` / `package-lock.json`: only tasks labelled `touches-deps` change dependencies.
  Most dependencies are already installed.
- `CLAUDE.md`, `docs/PLAN.md`: changed only in dedicated planning PRs.
- One component or module per file. Tests sit next to their code.
- No generated files are committed, except `public/icons/*` (regenerated only by icon tasks).

## 10. Commands

| Command                             | What                                                                             |
| ----------------------------------- | -------------------------------------------------------------------------------- |
| `npm run dev`                       | Dev server (http://localhost:5173/FikaChats/)                                    |
| `npm test`                          | Unit and component tests (Vitest)                                                |
| `npm run test:e2e`                  | Playwright e2e (builds are served via `vite preview`; run `npm run build` first) |
| `npm run ci`                        | Everything CI runs, in order                                                     |
| `npm run validate:content`          | Schema-validate `content/`                                                       |
| `npm run content:review`            | List `uncertain` content entries                                                 |
| `npm run icons`                     | Regenerate icons from `assets/icon.svg`                                          |
| `scripts/whats-next.sh`             | Ready / in-progress / awaiting-approval / blocked tasks                          |
| `node scripts/sync-task-issues.mjs` | Create GitHub issues for task files that don't have one                          |
