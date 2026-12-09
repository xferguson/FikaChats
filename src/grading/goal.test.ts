import { describe, expect, it } from 'vitest';
import type { Content } from '../content/validate';
import { rngFromSeed } from '../engine/rng';
import type { ItemCategory, OrderLine, Round } from '../engine/types';
import { evaluateGoal, orderTotal, totalLine } from './goal';

const round: Round = {
  scenarioId: 'cafe',
  seed: 'T1',
  menu: [
    { nounId: 'kaffe', price: 30, available: true },
    { nounId: 'bulle', price: 25, available: true },
    { nounId: 'juice', price: 40, available: true },
    { nounId: 'tart', price: 20, available: false },
  ],
  beats: [],
  goal: {
    briefEn: 'x',
    budget: 80,
    requirements: [
      { category: 'hot-drink', quantity: 1 },
      { category: 'sweet', quantity: 2 },
    ],
  },
};
const categoryOf = new Map<string, ItemCategory | undefined>([
  ['kaffe', 'hot-drink'],
  ['bulle', 'sweet'],
  ['juice', 'cold-drink'],
  ['tart', 'sweet'],
]);
const line = (nounId: string, quantity = 1): OrderLine => ({ nounId, quantity });

describe('orderTotal', () => {
  it('sums price times quantity over available items', () => {
    expect(orderTotal(round, [line('kaffe'), line('bulle', 2)])).toBe(80);
    expect(orderTotal(round, [])).toBe(0);
  });
});

describe('evaluateGoal', () => {
  const cases: readonly [string, readonly OrderLine[], string | undefined, boolean, string[]][] = [
    ['success', [line('kaffe'), line('bulle', 2)], 'kort', true, []],
    [
      'over budget',
      [line('kaffe'), line('bulle', 2), line('juice')],
      'swish',
      false,
      ['over-budget'],
    ],
    ['missing category', [line('bulle', 2)], 'kort', false, ['missing-category']],
    ['wrong quantity', [line('kaffe'), line('bulle')], 'kort', false, ['missing-category']],
    ['no payment', [line('kaffe'), line('bulle', 2)], undefined, false, ['no-payment']],
    ['empty order', [], 'kort', false, ['missing-category']],
    ['unavailable item', [line('kaffe'), line('tart', 2)], 'kontant', false, ['missing-category']],
  ];
  it.each(cases)('%s', (_n, order, method, success, problems) => {
    const result = evaluateGoal(round, order, method, categoryOf);
    expect(result.success).toBe(success);
    expect(result.problems).toEqual(problems);
  });

  it('reports the total', () => {
    expect(evaluateGoal(round, [line('kaffe')], 'kort', categoryOf).total).toBe(30);
  });

  it('is independent of grammar: takes no parse or errors', () => {
    expect(evaluateGoal.length).toBe(4);
  });
});

describe('totalLine', () => {
  const mk = (id: string, beat: string, sv: string) => ({
    id,
    scenario: 'cafe',
    beat,
    sv,
    glossEn: 'g',
    source: 's',
    confidence: 'verified' as const,
  });
  const content = {
    lines: [
      mk('a', 'total', 'Det blir {price}.'),
      mk('b', 'price', '{price} Xs'),
      mk('c', 'price-one', '{price} X'),
    ],
  } as unknown as Content;
  const rng = rngFromSeed('seed');

  it('uses the plural price template for amounts other than 1', () => {
    expect(totalLine(content, 'cafe', 74, rng)?.text).toBe('Det blir 74 Xs.');
  });
  it('uses the singular price template for 1', () => {
    expect(totalLine(content, 'cafe', 1, rng)?.text).toBe('Det blir 1 X.');
  });
  it('falls back to bare digits without a price template', () => {
    const bare = { lines: [mk('a', 'total', 'Det blir {price}.')] } as unknown as Content;
    expect(totalLine(bare, 'cafe', 74, rng)?.text).toBe('Det blir 74.');
  });
  it('returns undefined when no total template exists', () => {
    expect(totalLine({ lines: [] } as unknown as Content, 'cafe', 5, rng)).toBeUndefined();
  });
});
