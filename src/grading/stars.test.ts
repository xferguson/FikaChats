import { describe, expect, it } from 'vitest';
import type { GrammarError } from '../engine/types';
import { MAX_ERRORS_FOR_TWO_STARS, starsFor } from './stars';

const errs = (n: number): readonly GrammarError[] =>
  Array.from({ length: n }, (_, i) => ({ type: 'gender' as const, word: `w${i}` }));

describe('starsFor', () => {
  it.each([
    { completed: false, errors: 0, stars: 0 },
    { completed: false, errors: 5, stars: 0 },
    { completed: true, errors: 0, stars: 3 },
    { completed: true, errors: 1, stars: 2 },
    { completed: true, errors: MAX_ERRORS_FOR_TWO_STARS, stars: 2 },
    { completed: true, errors: MAX_ERRORS_FOR_TWO_STARS + 1, stars: 1 },
    { completed: true, errors: 50, stars: 1 },
  ])('completed=$completed errors=$errors -> $stars', ({ completed, errors, stars }) => {
    expect(starsFor(completed, errs(errors))).toBe(stars);
  });
});
