import { describe, expect, it } from 'vitest';
import { miniContent } from '../test/fixtures/miniContent';
import type { Parse } from '../parser/types';
import type { Content } from '../content/validate';
import type { ParseResult, ParsedIntent } from './types';
import { rngFromSeed } from './rng';
import { startRound, step, summarise } from './round';
import { cafeScenario } from './scenarios/cafe';

const line = (id: string, beat: string) => ({
  id,
  scenario: 'cafe',
  beat,
  sv: `sv-${id}`,
  glossEn: `en-${id}`,
  source: 'test fixture',
  confidence: 'verified' as const,
});

const content: Content = {
  ...miniContent,
  lines: [
    line('greet-1', 'greet'),
    line('order-1', 'order-prompt'),
    line('pay-1', 'pay-prompt'),
    line('bye-1', 'bye'),
    { ...line('total-1', 'total'), sv: 'sv-total {price}', glossEn: 'en-total {price}' },
    { ...line('price-1', 'price'), sv: '{price} sv-plural', glossEn: '{price} en-plural' },
    { ...line('price-one-1', 'price-one'), sv: '{price} sv-one', glossEn: '{price} en-one' },
    line('clarify-1', 'not-understood'),
    line('rephrase-1', 'rephrase-order'),
    line('nudge-1', 'nudge-order'),
  ],
};

const understood = (...intents: ParsedIntent[]): ParseResult => ({
  kind: 'understood',
  intents,
  errors: [],
  tokens: [],
});
const notUnderstood: ParseResult = { kind: 'not-understood', tokens: [], reason: 'stub' };

const item = cafeScenario.menu[0]?.nounId ?? '';
const stubs: Record<string, ParseResult> = {
  greet: understood({ intent: 'greet', slots: [] }),
  order: understood({
    intent: 'order',
    slots: [
      { slot: 'item', value: item, quantity: 2 },
      { slot: 'item', value: 'not-on-menu' },
    ],
  }),
  pay: understood({ intent: 'pay', slots: [] }),
  gender: {
    kind: 'understood',
    intents: [{ intent: 'greet', slots: [] }],
    errors: [{ type: 'gender', word: 'bulle' }],
    tokens: [],
  },
};
const parse: Parse = (input) => stubs[input] ?? notUnderstood;
const deps = { parse, content };
const start = () => startRound(cafeScenario, rngFromSeed('K7Q2'), content);

describe('startRound', () => {
  it('begins at greet with a barista greeting from content', () => {
    const s = start();
    expect(s.beat).toBe('greet');
    expect(s.status).toBe('in-progress');
    expect(s.turns[0]).toMatchObject({ speaker: 'barista', text: 'sv-greet-1' });
    expect(s.round.seed).toBe('K7Q2');
    expect(s.order).toEqual([]);
  });
});

describe('barista prompts', () => {
  it('speaks the order prompt after greet and the pay prompt after order', () => {
    const afterGreet = step(start(), 'greet', deps);
    expect(afterGreet.turns.at(-1)).toMatchObject({ speaker: 'barista', text: 'sv-order-1' });
    const afterOrder = step(afterGreet, 'order', deps);
    expect(afterOrder.turns.at(-1)).toMatchObject({ speaker: 'barista', text: 'sv-pay-1' });
  });
});

describe('step', () => {
  it('advances on the expected intent and appends learner + barista turns', () => {
    const s0 = start();
    const snapshot = JSON.stringify(s0);
    const s1 = step(s0, 'greet', deps);
    expect(JSON.stringify(s0)).toBe(snapshot);
    expect(s1.beat).toBe('order');
    expect(s1.turns.slice(-2).map((t) => t.speaker)).toEqual(['learner', 'barista']);
    expect(s1.turns.at(-2)?.parse?.kind).toBe('understood');
    expect(s1.turns.at(-1)?.text).toBe('sv-order-1');
  });

  it('adds order lines only for menu items', () => {
    const s = step(step(start(), 'greet', deps), 'order', deps);
    expect(s.order).toEqual([{ nounId: item, quantity: 2 }]);
    expect(s.beat).toBe('pay');
  });

  it('counts a miss and says clarify on not-understood input', () => {
    const s0 = step(start(), 'greet', deps);
    const s1 = step(s0, 'blah', deps);
    expect(s1.misses).toBe(1);
    expect(s1.beat).toBe('order');
    expect(s1.turns.at(-1)).toMatchObject({ speaker: 'barista', text: 'sv-clarify-1' });
    const s2 = step(s1, 'blah', deps);
    expect(s2.misses).toBe(2);
    expect(s2.turns.at(-1)?.text).toBe('sv-rephrase-1');
    const s3 = step(s2, 'blah', deps);
    expect(s3.turns.at(-1)).toMatchObject({ text: 'en-nudge-1', lang: 'en' });
    const s4 = step(s3, 'Jag vill ha en kanelbulle', { ...deps, parse: () => notUnderstood });
    expect(s4.misses).toBe(4);
    expect(s4.turns.at(-1)?.text).toBe('en-nudge-1');
  });

  it('treats an understood but unexpected intent as a miss', () => {
    const s = step(start(), 'pay', deps);
    expect(s.misses).toBe(1);
    expect(s.beat).toBe('greet');
  });

  it('resets misses on progress and completes after pay', () => {
    let s = step(start(), 'blah', deps);
    s = step(s, 'greet', deps);
    expect(s.misses).toBe(0);
    s = step(step(s, 'order', deps), 'pay', deps);
    expect(s.status).toBe('completed');
    expect(s.beat).toBe('done');
    expect(s.turns.at(-1)?.text).toBe('sv-bye-1');
  });

  it('ignores input once completed', () => {
    let s = start();
    for (const i of ['greet', 'order', 'pay']) s = step(s, i, deps);
    expect(step(s, 'greet', deps)).toBe(s);
  });

  it('does not order when no valid items are given', () => {
    const s0 = step(start(), 'greet', deps);
    const only: Parse = () =>
      understood({ intent: 'order', slots: [{ slot: 'item', value: 'nope' }] });
    const s1 = step(s0, 'x', { parse: only, content });
    expect(s1.misses).toBe(1);
    expect(s1.order).toEqual([]);
  });

  it('merges repeated items and defaults quantity to 1', () => {
    const s0 = step(start(), 'greet', deps);
    const twice: Parse = () =>
      understood({
        intent: 'order',
        slots: [
          { slot: 'item', value: item },
          { slot: 'item', value: item, quantity: 2 },
        ],
      });
    expect(step(s0, 'x', { parse: twice, content }).order).toEqual([{ nounId: item, quantity: 3 }]);
  });

  it('ignores unavailable items and states with an unknown beat', () => {
    const s0 = step(start(), 'greet', deps);
    const closed = {
      ...s0,
      round: { ...s0.round, menu: s0.round.menu.map((m) => ({ ...m, available: false })) },
    };
    expect(step(closed, 'order', deps).order).toEqual([]);
    const odd = { ...s0, beat: 'nonsense' };
    expect(step(odd, 'greet', deps)).toBe(odd);
  });

  it('works when content has no lines for a beat', () => {
    const s = step(start(), 'greet', { parse, content: { ...content, lines: [] } });
    expect(s.beat).toBe('order');
  });
});

describe('summarise', () => {
  it('reports completion, errors and stars', () => {
    let s = step(start(), 'gender', deps);
    expect(summarise(s, '2026-01-01T00:00:00Z')).toMatchObject({
      taskCompleted: false,
      stars: 0,
      errors: [{ type: 'gender', word: 'bulle' }],
    });
    for (const i of ['order', 'order', 'pay']) s = step(s, i, deps);
    expect(summarise(s, '2026-01-01T00:00:00Z')).toMatchObject({
      scenarioId: cafeScenario.id,
      seed: 'K7Q2',
      taskCompleted: true,
      stars: 1,
      completedAt: '2026-01-01T00:00:00Z',
    });
  });
});

describe('pay beat total', () => {
  it('states the inflected total before the pay prompt (plural)', () => {
    let s = startRound(cafeScenario, rngFromSeed('K7Q2'), content);
    for (const i of ['greet', 'order']) s = step(s, i, deps);
    expect(s.turns.slice(-2).map((t) => t.text)).toEqual(['sv-total 60 sv-plural', 'sv-pay-1']);
  });

  it('uses the singular price phrase for exactly 1', () => {
    const cheap = {
      ...cafeScenario,
      menu: cafeScenario.menu.map((m) => ({ ...m, price: 1 })),
      goal: { ...cafeScenario.goal, budget: 10 },
    };
    const one = understood({
      intent: 'order',
      slots: [{ slot: 'item', value: item, quantity: 1 }],
    });
    let s = startRound(cheap, rngFromSeed('K7Q2'), content);
    s = step(s, 'greet', deps);
    s = step(s, 'one', { parse: () => one, content });
    expect(s.turns.at(-2)?.text).toBe('sv-total 1 sv-one');
  });
});

describe('summarise goal evaluation', () => {
  const at = '2026-01-01T00:00:00Z';
  const played = (scenario: typeof cafeScenario) => {
    let s = startRound(scenario, rngFromSeed('K7Q2'), content);
    for (const i of ['greet', 'order', 'pay']) s = step(s, i, deps);
    return s;
  };

  it('succeeds in budget with no problems', () => {
    expect(summarise(played(cafeScenario), at)).toMatchObject({
      taskCompleted: true,
      goalProblems: [],
    });
  });

  it('fails over budget and says why', () => {
    const tight = { ...cafeScenario, goal: { ...cafeScenario.goal, budget: 50 } };
    expect(summarise(played(tight), at)).toMatchObject({
      taskCompleted: false,
      goalProblems: ['over-budget'],
    });
  });

  it('fails when a required category is missing', () => {
    const needy = {
      ...cafeScenario,
      goal: {
        ...cafeScenario.goal,
        requirements: [{ category: 'hot-drink' as const, quantity: 1 }],
      },
    };
    const categoryOf = new Map([[item, 'sweet' as const]]);
    expect(summarise(played(needy), at, categoryOf)).toMatchObject({
      taskCompleted: false,
      goalProblems: ['missing-category'],
    });
  });
});
