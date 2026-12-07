/**
 * Normalise learner input for matching: lower-case, punctuation stripped, whitespace collapsed.
 * Letters are never rewritten: `a`/`o` typed in place of `å/ä/ö` is NOT silently corrected.
 * (Extension point: a later "spelling" note can compare `Token.raw` against a suggested form
 * without changing what the matcher sees.)
 */
export const normalise = (input: string): string =>
  input
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
