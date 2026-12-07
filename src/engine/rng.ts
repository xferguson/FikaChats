/**
 * Seeded RNG (mulberry32) as pure state-passing functions. No clock, no Math.random.
 */
import type { NextFloat, RngState } from './types';

/** Human-friendly alphabet: no 0/O/1/I. */
const SEED_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const SEED_LENGTH = 4;

/** FNV-1a 32-bit hash of a string. */
export const seedFromString = (text: string): number => {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h = Math.imul(h ^ text.charCodeAt(i), 0x01000193);
  }
  return h >>> 0;
};

/** Short shareable seed derived from any integer (the shell supplies the entropy). */
export const seedFromNumber = (n: number): string => {
  let x = seedFromString(String(Math.trunc(n)));
  let out = '';
  for (let i = 0; i < SEED_LENGTH; i++) {
    out += SEED_ALPHABET.charAt(x % SEED_ALPHABET.length);
    x = Math.floor(x / SEED_ALPHABET.length) + Math.imul(x, 31);
    x >>>= 0;
  }
  return out;
};

export const rngFromSeed = (seed: string): RngState => ({ seed, state: seedFromString(seed) });

/** Deterministic RNG state for the nth step of a seeded round. */
export const rngAt = (seed: string, offset: number): RngState => ({
  seed,
  state: (seedFromString(seed) + Math.imul(offset, 0x9e3779b9)) >>> 0,
});

export const nextFloat: NextFloat = (rng) => {
  const state = (rng.state + 0x6d2b79f5) >>> 0;
  let t = state;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  const value = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  return [value, { seed: rng.seed, state }];
};

/** Picks one item uniformly; undefined for an empty list. */
export const pick = <T>(
  rng: RngState,
  items: readonly T[],
): readonly [value: T | undefined, next: RngState] => {
  const [f, next] = nextFloat(rng);
  return [items[Math.floor(f * items.length)], next];
};
