/** Minimum content counts for content v0 (T1.3). Looks entries up by id, never by Swedish form. */
import { describe, expect, it } from 'vitest';
import { validateContentFiles } from './validate';

const files = import.meta.glob<unknown>('/content/**/*.json', { eager: true, import: 'default' });
const { content, errors, uncertain } = validateContentFiles(
  Object.fromEntries(Object.entries(files).map(([path, value]) => [path.slice(1), value])),
);

const wordIds = new Set(content.words.map((w) => w.id));
const missing = (ids: readonly string[]): string[] => ids.filter((i) => !wordIds.has(i));

describe('content v0 counts', () => {
  it('validates with no errors and no uncertain core entries', () => {
    expect(errors).toEqual([]);
    expect(uncertain).toEqual([]);
  });

  it('has at least 8 cafe nouns of each gender', () => {
    const common = content.nouns.filter((n) => n.gender === 'common');
    const neuter = content.nouns.filter((n) => n.gender === 'neuter');
    expect(common.length).toBeGreaterThanOrEqual(8);
    expect(neuter.length).toBeGreaterThanOrEqual(8);
  });

  it('has the indefinite articles en and ett', () => {
    expect(missing(['en', 'ett'])).toEqual([]);
  });

  it('has numerals 1 to 5', () => {
    const values = content.words.filter((w) => w.pos === 'numeral').map((w) => w.value);
    for (const v of [1, 2, 3, 4, 5]) expect(values).toContain(v);
  });

  it('has politeness and filler words', () => {
    expect(missing(['tack', 'garna', 'snalla', 'hej', 'hejsan', 'ja', 'nej'])).toEqual([]);
  });

  it('has common verbs', () => {
    expect(missing(['vill', 'ha', 'kan', 'fa', 'tar', 'betalar'])).toEqual([]);
  });

  it.each([
    'greet',
    'order-prompt',
    'anything-else',
    'total',
    'pay-prompt',
    'bye',
    'not-understood',
  ])('has at least 2 glossed barista variants for beat %s', (beat) => {
    const lines = content.lines.filter((l) => l.scenario === 'cafe' && l.beat === beat);
    expect(lines.length).toBeGreaterThanOrEqual(2);
    for (const l of lines) expect(l.glossEn.length).toBeGreaterThan(0);
  });

  it('uses a {price} placeholder in total lines', () => {
    const totals = content.lines.filter((l) => l.beat === 'total');
    for (const l of totals) expect(l.sv).toContain('{price}');
  });
});
