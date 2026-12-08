import { describe, expect, it } from 'vitest';
import type { Content } from '../content/validate';
import { miniContent } from '../test/fixtures/miniContent';
import { escalate } from './misses';
import { rngFromSeed } from './rng';

const line = (id: string, beat: string, glossEn = `en-${id}`) => ({
  id,
  scenario: 'cafe',
  beat,
  sv: `sv-${id}`,
  glossEn,
  source: 'test fixture',
  confidence: 'verified' as const,
});

const content: Content = {
  ...miniContent,
  lines: [
    line('nu-1', 'not-understood'),
    line('re-order', 'rephrase-order'),
    line('nudge-order', 'nudge-order', 'Tell the barista what you want.'),
    line('nudge-greet', 'nudge-greet'),
  ],
};
const rng = rngFromSeed('K7Q2');

describe('escalate', () => {
  it.each([
    [1, 'order', 'sv-nu-1', 'sv'],
    [2, 'order', 'sv-re-order', 'sv'],
    [3, 'order', 'Tell the barista what you want.', 'en'],
    [7, 'order', 'Tell the barista what you want.', 'en'],
  ])('miss %i in %s -> %s', (misses, beat, text, lang) => {
    const turns = escalate(misses, beat, content, rng, 'cafe');
    expect(turns).toHaveLength(1);
    expect(turns[0]).toMatchObject({ speaker: 'barista', text });
    expect(turns[0]?.lang ?? 'sv').toBe(lang);
  });

  it('falls back to the previous level when a beat has no line for its level', () => {
    expect(escalate(2, 'greet', content, rng, 'cafe')[0]?.text).toBe('sv-nu-1');
    expect(escalate(3, 'pay', content, rng, 'cafe')[0]?.text).toBe('sv-nu-1');
  });

  it('returns nothing when there is no line at all, and for zero misses', () => {
    expect(escalate(1, 'order', { ...miniContent, lines: [] }, rng, 'cafe')).toEqual([]);
    expect(escalate(0, 'order', content, rng, 'cafe')).toEqual([]);
  });
});
