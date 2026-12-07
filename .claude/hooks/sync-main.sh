#!/usr/bin/env bash
# SessionStart hook: make local `main` identical to `origin/main` so every session
# starts from the latest merged state. Never touches uncommitted work.
set -u
cd "${CLAUDE_PROJECT_DIR:-$(git rev-parse --show-toplevel 2>/dev/null || pwd)}" || exit 0

git fetch --quiet origin main 2>/dev/null || { echo "sync-main: fetch failed (offline?)"; exit 0; }

current="$(git rev-parse --abbrev-ref HEAD 2>/dev/null || echo '')"
if [ "$current" = "main" ]; then
  if git merge --ff-only --quiet origin/main 2>/dev/null; then
    echo "sync-main: main fast-forwarded to $(git rev-parse --short origin/main)"
  else
    echo "sync-main: WARNING local main has diverged from origin/main; do not commit on main"
  fi
else
  # Move the local main ref without checking it out.
  git branch -f main origin/main >/dev/null 2>&1 \
    && echo "sync-main: local main updated to $(git rev-parse --short origin/main) (on branch $current)"
fi

# Install dependencies if missing (fresh cloud containers).
if [ ! -d node_modules ]; then
  npm ci --silent >/dev/null 2>&1 && echo "sync-main: npm ci done" || echo "sync-main: npm ci failed"
fi
exit 0
