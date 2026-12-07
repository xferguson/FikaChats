# Content

All Swedish content: one JSON entry per file, discovered by directory. Schema: `src/content/schema.ts`.
The file name (without `.json`) must equal the entry `id`. Validate with `npm run validate:content`.

| Directory           | Schema           | Example                                  |
| ------------------- | ---------------- | ---------------------------------------- |
| `nouns/`            | `NounEntry`      | `nouns/kanelbulle.json`                  |
| `adjectives/`       | `AdjectiveEntry` | `adjectives/stor.json`                   |
| `words/`            | `WordEntry`      | `words/ett.json` (articles, numerals, …) |
| `lines/<scenario>/` | `BaristaLine`    | `lines/cafe/greet-hej.json`              |
| `patterns/`         | `IntentPattern`  | `patterns/order-basic.json`              |
| `corpus/`           | `CorpusFile`     | `corpus/order.json`                      |
| `models/`           | `ModelAnswer`    | `models/cafe-order-1.json`               |

Rules (see CLAUDE.md §5): verify against SAOL/svenska.se, cite `source`, and mark anything unverified
`"confidence": "uncertain"` with `notes`. Uncertain entries are excluded from rounds; list them with
`npm run content:review`. ids are kebab-case ASCII (`smorgas`, not `smörgås`).
