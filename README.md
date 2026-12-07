# FikaChats ☕

Practise **spontaneous Swedish** in realistic, replayable situations. Type free-form Swedish to get
through a scene (order at a café…) and the app grades whether it worked, whether it was correct, and
shows native models of what's natural. It is a static PWA with no backend and no runtime AI.

**Live:** https://xferguson.github.io/FikaChats/ (install it: on iOS, Safari → Share → _Add to Home Screen_;
on Android, Chrome → _Install app_).

- Plan: [`docs/PLAN.md`](docs/PLAN.md) · Tasks: [`docs/tasks/`](docs/tasks/) · Agent rules: [`CLAUDE.md`](CLAUDE.md)
- What's next: `scripts/whats-next.sh` (live status from GitHub issues)

## Develop

```bash
npm ci
npx playwright install chromium   # once, for e2e
npm run dev                       # http://localhost:5173/FikaChats/
npm run ci                        # everything CI runs
```

## One-time repository settings (owner)

Agents can't change these. Click through once:

1. **Settings → Pages → Build and deployment → Source: _GitHub Actions_.** After that, re-run the
   "Deploy to GitHub Pages" workflow (Actions tab → Run workflow) for the first deploy.
2. **Settings → General → Pull Requests:**
   - ☑ Allow squash merging (you may untick merge commits and rebase merging)
   - ☑ **Allow auto-merge**
   - ☑ Automatically delete head branches
3. **Settings → Branches (or Rules → Rulesets) → add a rule for `main`:**
   - ☑ Require a pull request before merging, with **0 required approvals** (agents merge on green)
   - ☑ Require status checks to pass → add **`ci`** (it appears after the first CI run) and
     ☑ Require branches to be up to date
   - ☐ Leave "Do not allow bypassing" **off**, so you as admin can still fix things in an emergency
4. **Settings → Actions → General → Workflow permissions:** "Read and write permissions" and
   ☑ "Allow GitHub Actions to create and approve pull requests" (optional, future automation).
