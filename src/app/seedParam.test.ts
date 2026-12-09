import { describe, expect, it } from 'vitest';
import { seedFromSearch, twistsFromSearch } from './seedParam';

describe('seedFromSearch', () => {
  it('reads a valid seed', () => {
    expect(seedFromSearch('?seed=AAAA')).toBe('AAAA');
    expect(seedFromSearch('?x=1&seed=k7q2')).toBe('k7q2');
  });
  it('ignores a missing, empty or malformed seed', () => {
    expect(seedFromSearch('')).toBeUndefined();
    expect(seedFromSearch('?seed=')).toBeUndefined();
    expect(seedFromSearch('?seed=<script>')).toBeUndefined();
    expect(seedFromSearch(`?seed=${'A'.repeat(17)}`)).toBeUndefined();
  });
});

describe('twistsFromSearch', () => {
  it('reads off and every branch id', () => {
    expect(twistsFromSearch('?twists=off')).toBe('off');
    for (const id of ['out-of-stock', 'anything-else', 'size', 'milk', 'here-or-togo']) {
      expect(twistsFromSearch(`?seed=A&twists=${id}`)).toBe(id);
    }
  });
  it('treats missing or unknown values as not set', () => {
    expect(twistsFromSearch('')).toBeUndefined();
    expect(twistsFromSearch('?twists=')).toBeUndefined();
    expect(twistsFromSearch('?twists=bogus')).toBeUndefined();
    expect(twistsFromSearch('?twists=<script>')).toBeUndefined();
  });
});
