import { describe, expect, it } from 'vitest';
import type { Content } from '../content/validate';
import { miniContent } from '../test/fixtures/miniContent';
import { answerQuestion, QUESTION_INTENTS } from './questions';
import { rngFromSeed } from './rng';
import type { MenuItem } from './types';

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
    line('p1', 'answer-price', '{item} kostar {price} kronor.'),
    line('h1', 'answer-have-yes', 'Ja, det har vi.'),
    line('h2', 'answer-have-no', 'Nej, tyvärr, det har vi inte.'),
  ],
};
const menu: readonly MenuItem[] = [
  { nounId: 'kanelbulle', price: 30, available: true },
  { nounId: 'kaka', price: 25, available: false },
];
const rng = rngFromSeed('TEST');
const answer = (intent: string, slots: { slot: string; value: string }[]) =>
  answerQuestion({ intent, slots }, { menu, scenarioId: 'cafe', content, rng });

describe('answerQuestion', () => {
  it('lists the question intents', () => {
    expect(QUESTION_INTENTS).toEqual(['ask-price', 'ask-have']);
  });

  it('answers a price from the menu using the definite form', () => {
    const turns = answer('ask-price', [{ slot: 'item', value: 'kanelbulle' }]);
    expect(turns).toHaveLength(1);
    expect(turns[0]?.speaker).toBe('barista');
    expect(turns[0]?.text).toBe('Kanelbullen kostar 30 kronor.');
  });

  it('says yes for an available item', () => {
    expect(answer('ask-have', [{ slot: 'item', value: 'kanelbulle' }])[0]?.text).toBe(
      'Ja, det har vi.',
    );
  });

  it('says Nej, tyvärr for an unavailable or unknown item or a diet', () => {
    for (const slot of [
      { slot: 'item', value: 'kaka' },
      { slot: 'item', value: 'latte' },
      { slot: 'diet', value: 'glutenfritt' },
    ]) {
      expect(answer('ask-have', [slot])[0]?.text).toMatch(/^Nej, tyvärr/);
    }
    expect(answer('ask-price', [{ slot: 'item', value: 'latte' }])[0]?.text).toMatch(
      /^Nej, tyvärr/,
    );
  });

  it('returns no turns for a non-question intent', () => {
    expect(answer('order', [])).toEqual([]);
  });
});
