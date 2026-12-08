#!/usr/bin/env bash
# What's next? Lists task issues by state, computed live from GitHub (the only status source).
#
#   READY              open, not claimed, every "Depends on: #N" issue is closed
#   IN PROGRESS        open with label `in-progress` (claimed by a session); stale if >24h untouched
#   AWAITING APPROVAL  open with label `awaiting-approval` (PR up, waiting for the user's "approved")
#   BLOCKED            open, waiting on unfinished dependencies
#   YOUR ACTION        open with label `user-action`: needs the user, never claimed by agents
#
# Items carry a [batch N] tag (label `batch:N`); "do batch N" means run every READY item with that tag.
#
# Usage: scripts/whats-next.sh [--json]
set -euo pipefail

REPO="${FIKACHATS_REPO:-$(git remote get-url origin | sed -E 's#.*github\.com[:/]([^/]+/[^/.]+)(\.git)?$#\1#')}"

fetch_all() {
  local page=1 out='[]' batch
  while :; do
    batch="$(gh api "repos/${REPO}/issues?state=all&per_page=100&page=${page}")"
    [ "$(jq 'length' <<<"$batch")" -eq 0 ] && break
    out="$(jq -s 'add' <(echo "$out") <(echo "$batch"))"
    page=$((page + 1))
  done
  # Drop pull requests; keep only task issues (those with a slice:* label).
  jq '[.[] | select(.pull_request | not) | select(any(.labels[]; .name | startswith("slice:")))]' <<<"$out"
}

issues="$(fetch_all)"
now="$(date -u +%s)"

report="$(jq --argjson now "$now" '
  def labels: [.labels[].name];
  def slice: (labels | map(select(startswith("slice:"))) | first // "slice:?");
  def deps: ((.body // "") | [scan("(?im)^depends on:\\s*(.*)$")[0] | scan("#([0-9]+)")[0] | tonumber]);
  (map({key: (.number | tostring), value: .state}) | from_entries) as $state
  | map({
      number, title, url: .html_url, slice: slice,
      labels: labels,
      deps: deps,
      open_deps: [deps[] | select(($state[tostring] // "open") != "closed")],
      age_h: ((($now - (.updated_at | fromdateiso8601)) / 3600) | floor),
      state
    })
  | map(select(.state == "open"))
  | {
      ready: map(select((.labels | index("in-progress") | not)
                        and (.labels | index("awaiting-approval") | not)
                        and (.labels | index("user-action") | not)
                        and (.open_deps | length) == 0)),
      user_action: map(select(.labels | index("user-action"))),
      in_progress: map(select(.labels | index("in-progress"))),
      awaiting_approval: map(select(.labels | index("awaiting-approval"))),
      blocked: map(select((.labels | index("in-progress") | not)
                          and (.labels | index("awaiting-approval") | not)
                          and (.labels | index("user-action") | not)
                          and (.open_deps | length) > 0))
    }
' <<<"$issues")"

if [ "${1:-}" = "--json" ]; then echo "$report"; exit 0; fi

print_section() {
  local title="$1" key="$2"
  echo "== ${title} =="
  jq -r --arg k "$key" '
    .[$k] | if length == 0 then "  (none)" else
    group_by(.slice)[] | "  [\(.[0].slice)]", (.[] |
      "    #\(.number) \(.title)"
      + ((.labels | map(select(startswith("batch:"))) | first // null) as $b | if $b then "  [batch " + ($b | ltrimstr("batch:")) + "]" else "" end)
      + (if (.labels | index("needs-approval")) then "  ⛔ needs approval" else "" end)
      + (if (.labels | index("touches-deps")) then "  📦 touches deps" else "" end)
      + (if $k == "in_progress" and .age_h >= 24 then "  ⚠ stale (\(.age_h)h)" else "" end)
      + (if $k == "blocked" then "  ← waiting on " + (.open_deps | map("#\(.)") | join(", ")) else "" end))
    end' <<<"$report"
  echo
}

print_section "READY (pick these)" ready
print_section "IN PROGRESS (claimed by a session)" in_progress
print_section "AWAITING YOUR APPROVAL" awaiting_approval
print_section "BLOCKED" blocked
print_section "YOUR ACTION NEEDED (not for agents)" user_action
