import { checkAgreement } from '../grading/agreement';
import type { ParseResult, ParsedIntent, Token } from '../engine/types';
import { buildLexicon } from './lexicon';
import { matchPattern } from './patterns';
import { tokenise } from './tokenise';
import type { Parse } from './types';

const notUnderstood = (tokens: readonly Token[], reason: string): ParseResult => ({
  kind: 'not-understood',
  tokens,
  reason,
});

/**
 * normalise → tokenise → lexicon → intent patterns. Pure and total: never throws.
 * Politeness/filler words ("tack") are tolerated anywhere by being ignored when matching.
 * Understood input is checked for gender, definiteness and number errors (T2.1).
 */
export const parse: Parse = (input, ctx) => {
  const tokens = tokenise(input);
  if (tokens.length === 0) return notUnderstood(tokens, 'empty input');

  const lexicon = buildLexicon(ctx.content);
  const skippable = new Set(
    ctx.content.words
      .filter((w) => w.pos === 'politeness' || w.pos === 'filler')
      .map((w) => w.form.toLowerCase()),
  );
  const significant = tokens.filter((t) => !skippable.has(t.norm));
  if (significant.length === 0) return notUnderstood(tokens, 'only politeness or filler words');

  const matched: ParsedIntent[] = [];
  for (const entry of ctx.content.patterns) {
    for (const pattern of entry.patterns) {
      const slots = matchPattern(pattern, significant, ctx.content, lexicon);
      if (slots !== undefined) {
        matched.push({ intent: entry.intent, slots });
        break;
      }
    }
  }

  const expected = matched.find((m) => ctx.expectedIntents.includes(m.intent));
  if (expected !== undefined) {
    return {
      kind: 'understood',
      intents: [expected],
      errors: checkAgreement(tokens, ctx.content),
      tokens,
    };
  }
  const [other] = matched;
  return notUnderstood(
    tokens,
    other === undefined ? 'no pattern matched' : `intent "${other.intent}" not expected here`,
  );
};
