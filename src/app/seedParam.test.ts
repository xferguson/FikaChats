import { describe, expect, it } from 'vitest';
import { seedFromSearch } from './seedParam';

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
