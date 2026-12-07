import { describe, expect, it } from 'vitest';
import { miniContent } from './miniContent';

describe('miniContent fixture', () => {
  it('validates and contains both genders', () => {
    const genders = new Set(miniContent.nouns.map((n) => n.gender));
    expect(genders).toEqual(new Set(['common', 'neuter']));
    expect(miniContent.words.length).toBeGreaterThan(0);
  });
});
