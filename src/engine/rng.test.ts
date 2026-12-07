import { describe, expect, it } from 'vitest';
import { nextFloat, rngAt, rngFromSeed, seedFromNumber, seedFromString } from './rng';
import type { RngState } from './types';

const take = (rng: RngState, n: number): number[] => {
  const out: number[] = [];
  let cur = rng;
  for (let i = 0; i < n; i++) {
    const [v, next] = nextFloat(cur);
    out.push(v);
    cur = next;
  }
  return out;
};

describe('rng', () => {
  it('same seed gives the same sequence', () => {
    expect(take(rngFromSeed('K7Q2'), 10)).toEqual(take(rngFromSeed('K7Q2'), 10));
  });

  it('different seeds differ', () => {
    expect(take(rngFromSeed('K7Q2'), 5)).not.toEqual(take(rngFromSeed('K7Q3'), 5));
  });

  it('nextFloat never mutates and stays in [0, 1)', () => {
    const rng = rngFromSeed('ABCD');
    const frozen = Object.freeze({ ...rng });
    const [v, next] = nextFloat(frozen);
    expect(frozen).toEqual(rng);
    expect(next).not.toBe(frozen);
    expect(next.seed).toBe(rng.seed);
    for (const f of take(rng, 500)) {
      expect(f).toBeGreaterThanOrEqual(0);
      expect(f).toBeLessThan(1);
    }
    expect(nextFloat(rng)[0]).toBe(v);
  });

  it('seedFromString is stable and differs for different strings', () => {
    expect(seedFromString('hello')).toBe(seedFromString('hello'));
    expect(seedFromString('hello')).not.toBe(seedFromString('world'));
  });

  it('seedFromNumber gives a 4-char seed without ambiguous characters', () => {
    for (let n = 0; n < 2000; n += 7) {
      expect(seedFromNumber(n * 104729)).toMatch(/^[A-HJ-NP-Z2-9]{4}$/);
    }
    expect(seedFromNumber(1)).not.toBe(seedFromNumber(2));
  });

  it('rngAt is deterministic per offset', () => {
    expect(rngAt('K7Q2', 3)).toEqual(rngAt('K7Q2', 3));
    expect(rngAt('K7Q2', 3).state).not.toBe(rngAt('K7Q2', 4).state);
  });
});
