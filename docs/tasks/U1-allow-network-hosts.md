---
id: U1
title: YOU — allow Swedish-language reference sites in the cloud environment's network settings
slice: 7
batch: 0
depends: []
labels: [user-action]
---

## This one is for the user, not for agents

Agents cannot change the environment's network policy. It needs the user (it takes about two minutes at a
desk; it cannot be done from the phone app).

**Why:** the sandbox only reaches `svenska.se`. Every other Swedish reference site is blocked, so content
can only be checked against SAOL/SO word entries, never against real Swedish usage. These sites let agents
verify phrases by attestation in real text (replacing the unavailable native-speaker review).

**What to do:** in the Claude app or claude.ai/code, open the cloud environment menu in the session title bar
→ Edit → Network access. Under _Limited_, add these exact hosts to **Allowed domains** (wildcards are not
accepted) and leave "Allow package managers" ticked. Steps: https://code.claude.com/docs/en/cloud-environments#network-access

Hosts to allow (all confirmed blocked from the sandbox today, except where noted):

1. `korp.spraakbanken.gu.se` — Korp, the Swedish corpus search (most valuable: shows real sentences)
2. `ws.spraakbanken.gu.se` — Korp's API, which agents can query directly
3. `spraakbanken.gu.se` — Språkbanken documentation (corpus names, licences)
4. `sv.wiktionary.org` — phrases, inflections and usage notes
5. `en.wiktionary.org` — Swedish entries with English glosses
6. `www.isof.se` — Institutet för språk och folkminnen (hosts the Språkrådet guidance)
7. `www.sprakradet.se` — Språkrådet (language council advice, if it still resolves)
8. `tyda.se` — Swedish–English dictionary with example sentences
9. `sv.wikipedia.org` — usage in running text

Minimum useful set if you want to keep it short: 1, 2, 4, 5.

**Done when:** you close this issue. Agents then pick up the tasks that were waiting on it (T7.1, T9.2–T9.4).
You can also say "request the allowlist" in a session and an approval card will appear for the same list.

## Owns

- nothing in the repo
