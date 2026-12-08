import { describe, expect, it } from 'vitest';
import type { Content } from '../content/validate';
import type { Parse } from '../parser/types';
import { miniContent } from '../test/fixtures/miniContent';
import { rngFromSeed } from './rng';
import { startRound, step } from './round';
import { cafeScenario } from './scenarios/cafe';
import type { ParseResult } from './types';

const line = (id: string, beat: string, sv: string) => ({
  id,
  scenario: 'cafe',
  beat,
  sv,
  glossEn: `en-${id}`,
  source: 'test fixture',
  confidence: 'verified' as const,
});
const content: Content = {
  ...miniContent,
  lines: [
    line('greet-1', 'greet', 'Hej'),
    line('order-1', 'order', 'Vad vill du ha?'),
    line('no-1', 'answer-have-no', 'Nej, tyvärr, det har vi inte.'),
    line('yes-1', 'answer-have-yes', 'Ja, det har vi.'),
  ],
};
const item = cafeScenario.menu[0]?.nounId ?? '';
const ask = (intent: string, value: string): ParseResult => ({
  kind: 'understood',
  intents: [{ intent, slots: [{ slot: 'item', value }] }],
  errors: [],
  tokens: [],
});
const seen: (readonly string[])[] = [];
const parse: Parse = (input, ctx) => {
  seen.push(ctx.expectedIntents);
  if (input === 'have') return ask('ask-have', item);
  if (input === 'have-missing') return ask('ask-have', 'not-on-menu');
  return { kind: 'understood', intents: [{ intent: 'greet', slots: [] }], errors: [], tokens: [] };
};
const deps = { parse, content };

describe('step: menu questions', () => {
  it('answers without advancing the beat or counting a miss', () => {
    const s0 = startRound(cafeScenario, rngFromSeed('K7Q2'), content);
    const s1 = step(s0, 'have', deps);
    expect(s1.beat).toBe(s0.beat);
    expect(s1.misses).toBe(0);
    expect(s1.turns.slice(-2).map((t) => t.speaker)).toEqual(['learner', 'barista']);
    expect(s1.turns.at(-1)?.text).toBe('Ja, det har vi.');
    expect(seen.at(-1)).toEqual(['greet', 'ask-price', 'ask-have']);
  });

  it('says Nej, tyvärr for an item not on the menu', () => {
    const s1 = step(startRound(cafeScenario, rngFromSeed('K7Q2'), content), 'have-missing', deps);
    expect(s1.turns.at(-1)?.text).toMatch(/^Nej, tyvärr/);
    expect(s1.beat).toBe('greet');
  });
});
