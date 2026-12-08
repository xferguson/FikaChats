/**
 * Minimum content counts for content v1 (T2.5). Entries are counted from the raw files, so
 * "uncertain" entries (excluded from rounds) still count as authored content. Looks entries up by id.
 */
import { describe, expect, it } from 'vitest';
import { AdjectiveEntry, CorpusFile, NounEntry } from './schema';

const adjectives = Object.values(
  import.meta.glob<unknown>('/content/adjectives/*.json', { eager: true, import: 'default' }),
).map((x) => AdjectiveEntry.parse(x));
const nouns = Object.values(
  import.meta.glob<unknown>('/content/nouns/*.json', { eager: true, import: 'default' }),
).map((x) => NounEntry.parse(x));
const adjCorpus = Object.values(
  import.meta.glob<unknown>('/content/corpus/*-adjectives.json', {
    eager: true,
    import: 'default',
  }),
).map((x) => CorpusFile.parse(x));

const adjIds = new Set(adjectives.map((a) => a.id));
const nounIds = new Set(nouns.map((n) => n.id));

describe('content v1 counts', () => {
  it.each(['stor', 'liten', 'varm', 'kall', 'sot', 'glutenfri', 'laktosfri', 'vegansk'])(
    'has adjective %s',
    (id) => expect(adjIds.has(id)).toBe(true),
  );

  it('has at least 8 more nouns than v0 (24), including milk and size words', () => {
    expect(nouns.length).toBeGreaterThanOrEqual(32);
    expect(nounIds.has('havremjolk')).toBe(true);
    expect(nounIds.has('storlek')).toBe(true);
  });

  it('has an adjective-agreement corpus with agreement errors', () => {
    expect(adjCorpus.length).toBeGreaterThanOrEqual(1);
    const errors = adjCorpus.flatMap((c) => c.errors);
    expect(errors.length).toBeGreaterThanOrEqual(8);
    expect(errors.flatMap((e) => e.expect.map((x) => x.type))).toContain('agreement');
  });

  it('every unverified entry explains itself in notes', () => {
    for (const e of [...adjectives, ...nouns]) {
      if (e.confidence === 'uncertain') expect(e.notes?.length ?? 0).toBeGreaterThan(0);
    }
  });
});
