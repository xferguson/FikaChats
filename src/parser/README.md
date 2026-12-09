# Parser

Pure pipeline: `normalise` → `tokenise` → `buildLexicon(content)` → intent patterns → `ParseResult`.
`parse` never throws; unknown input yields `not-understood` with a developer-facing `reason`.
Politeness/filler words from `content/words` (e.g. "tack") are ignored when matching.
Intents not in `ctx.expectedIntents` are `not-understood`. `errors` is always `[]` in v0.

## Pattern mini-language

Patterns live in `content/patterns/*.json` (`{ id, intent, patterns: string[] }`). A pattern is
space-separated elements matched against the whole normalised utterance (lower-case, no punctuation):

| Element          | Meaning                                                                                                                                                                                                                                                                       |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `word`           | that exact word                                                                                                                                                                                                                                                               |
| `[word]`         | optional word                                                                                                                                                                                                                                                                 |
| `*`              | filler: zero or more arbitrary words                                                                                                                                                                                                                                          |
| `{item}`         | optional article/numeral/digits, optional adjectives (any form, agreement unchecked), then any noun form, then an ignored `med [adjective] noun` modifier; slot `item` = noun id, with `quantity` (default 1). Container + substance ("ett glas vatten") yields the substance |
| `{items}`        | one `{item}` or several joined by `och`; one `item` slot each                                                                                                                                                                                                                 |
| `{slot=@group}`  | any word whose content entry has `group: "group"` (e.g. `{method=@method}` for kort/Swish/kontant); emits slot `slot` with the word, lower-case                                                                                                                               |
| `{slot=literal}` | the word `literal`; emits slot `slot` with value `literal` (e.g. `{method=kort}`)                                                                                                                                                                                             |

The first matching pattern per intent wins. Agreement (e.g. `en` vs `ett`) is not checked here (T2.1).
