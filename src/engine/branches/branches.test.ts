import { describe, expect, it } from 'vitest';
import { miniContent } from '../../test/fixtures/miniContent';
import type { Content } from '../../content/validate';
import type { Parse } from '../../parser/types';
import { rngFromSeed } from '../rng';
import { startRound, step } from '../round';
import { cafeScenario } from '../scenarios/cafe';
import type { ParseResult, RoundState } from '../types';
import {
  BRANCHES,
  afterOrder,
  isBranchBeat,
  stepBranch,
  twistFromValue,
  type Twists,
} from './branches';

const line = (id: string, beat: string, sv = `sv-${id}`, glossEn = `en-${id}`) => ({
  id,
  scenario: 'cafe',
  beat,
  sv,
  glossEn,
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
    line('clarify-1', 'not-understood'),
    line('size-1', 'size'),
    line('here-1', 'here-or-togo'),
    line('milk-1', 'milk'),
    line('more-1', 'anything-else'),
    line('oos-1', 'out-of-stock', 'Tyvärr, {item} är slut.', 'Sorry, the {item} is sold out.'),
  ],
};

const understood = (intent: string, ...slots: [string, string][]): ParseResult => ({
  kind: 'understood',
  intents: [{ intent, slots: slots.map(([slot, value]) => ({ slot, value })) }],
  errors: [],
  tokens: [],
});
const parse: Parse = (input, ctx) => {
  const intent = ctx.expectedIntents[0] ?? '';
  if (input === 'nonsense') return { kind: 'not-understood', tokens: [], reason: 'stub' };
  if (input === 'ja') return understood('yes-no', ['answer', 'ja']);
  if (input === 'nej') return understood('yes-no', ['answer', 'nej']);
  return understood(intent);
};
const deps = { parse, content };

const item = cafeScenario.menu[0]?.nounId ?? '';
const drinkContent: Content = {
  ...content,
  nouns: content.nouns.map((n) => (n.id === item ? { ...n, category: 'hot-drink' as const } : n)),
};

const orderParse: Parse = (input, ctx) =>
  ctx.expectedIntents[0] === 'order'
    ? {
        kind: 'understood',
        intents: [{ intent: 'order', slots: [{ slot: 'item', value: item, quantity: 1 }] }],
        errors: [],
        tokens: [],
      }
    : parse(input, ctx);

/** Orders `item` from a fresh round seeded with `seed` and returns the state after the order beat. */
const afterOrdering = (seed: string, c: Content = content): RoundState => {
  const greeted = step(startRound(cafeScenario, rngFromSeed(seed), c), 'hej', {
    parse,
    content: c,
  });
  return step(greeted, 'en kanelbulle', { parse: orderParse, content: c });
};

const seeds = Array.from({ length: 400 }, (_, i) => `T${i}`);
const findSeed = (pred: (s: RoundState) => boolean, c: Content = content) =>
  seeds.find((seed) => pred(afterOrdering(seed, c)));

describe('registry', () => {
  it('declares the four clarifying branches, each with its own beat and intent', () => {
    expect(BRANCHES.map((b) => b.beat).sort()).toEqual([
      'anything-else',
      'here-or-togo',
      'milk',
      'size',
    ]);
    expect(isBranchBeat('size')).toBe(true);
    expect(isBranchBeat('pay')).toBe(false);
  });
});

describe('after the order is accepted', () => {
  it('is deterministic for a given seed', () => {
    const seed = seeds[0] ?? '';
    expect(afterOrdering(seed)).toEqual(afterOrdering(seed));
  });

  it('sometimes goes straight to pay, sometimes asks a clarifying question', () => {
    const beats = new Set(seeds.map((s) => afterOrdering(s).beat));
    expect(beats.has('pay')).toBe(true);
    expect([...beats].some(isBranchBeat)).toBe(true);
  });

  it.each(['here-or-togo', 'anything-else'])('can ask the %s question', (beat) => {
    const seed = findSeed((s) => s.beat === beat);
    expect(seed).toBeDefined();
    const state = afterOrdering(seed ?? '');
    expect(state.turns.at(-1)?.text).toBe(beat === 'anything-else' ? 'sv-more-1' : 'sv-here-1');
    expect(state.order).toEqual([{ nounId: item, quantity: 1 }]);
  });

  it('asks about size and milk only when the order contains a (hot) drink', () => {
    expect(seeds.some((s) => ['size', 'milk'].includes(afterOrdering(s).beat))).toBe(false);
    expect(findSeed((s) => s.beat === 'size', drinkContent)).toBeDefined();
    expect(findSeed((s) => s.beat === 'milk', drinkContent)).toBeDefined();
  });
});

describe('answering a clarifying question', () => {
  const asking = (beat: string) => afterOrdering(findSeed((s) => s.beat === beat) ?? '');

  it('moves on to pay after an answer', () => {
    const next = step(asking('here-or-togo'), 'här', deps);
    expect(next.beat).toBe('pay');
    expect(next.turns.at(-1)?.text).toBe('sv-pay-1');
    expect(next.misses).toBe(0);
  });

  it('asks again (with a clarify line) when the answer is not understood', () => {
    const next = step(asking('here-or-togo'), 'nonsense', deps);
    expect(next.beat).toBe('here-or-togo');
    expect(next.misses).toBe(1);
    expect(next.turns.at(-1)?.text).toBe('sv-clarify-1');
  });

  it('"nej" to anything-else moves to pay; "ja" returns to ordering', () => {
    const state = asking('anything-else');
    expect(step(state, 'nej', deps).beat).toBe('pay');
    const again = step(state, 'ja', deps);
    expect(again.beat).toBe('order');
    expect(again.turns.at(-1)?.text).toBe('sv-order-1');
  });

  it('expects the branch intent from the parser', () => {
    const seen: string[][] = [];
    const spy: Parse = (input, ctx) => {
      seen.push([...ctx.expectedIntents]);
      return parse(input, ctx);
    };
    stepBranch(asking('here-or-togo'), 'här', { parse: spy, content }, () => []);
    expect(seen).toEqual([['here-or-togo']]);
  });
});

describe('out of stock', () => {
  const soldOutSeed = findSeed((s) => s.round.menu.some((m) => !m.available));

  it('triggers for some seeds', () => {
    expect(soldOutSeed).toBeDefined();
  });

  it('uses the definite plural from content, never hand-typed', () => {
    const state = afterOrdering(soldOutSeed ?? '');
    const noun = content.nouns.find((n) => n.id === item);
    expect(noun?.forms.defPl).toBe('kanelbullarna');
    expect(state.turns.at(-1)?.text).toBe(`Tyvärr, ${noun?.forms.defPl ?? ''} är slut.`);
    expect(state.turns.at(-1)?.glossEn).toBe('Sorry, the cinnamon bun is sold out.');
  });

  it('removes the item from the order, marks it unavailable and stays in the order beat', () => {
    const state = afterOrdering(soldOutSeed ?? '');
    expect(state.beat).toBe('order');
    expect(state.order).toEqual([]);
    expect(state.round.menu.find((m) => m.nounId === item)?.available).toBe(false);
    expect(state.status).toBe('in-progress');
  });

  it('lets the learner choose again', () => {
    const state = afterOrdering(soldOutSeed ?? '');
    const other = cafeScenario.menu[1]?.nounId ?? '';
    const reorder: Parse = () => ({
      kind: 'understood',
      intents: [{ intent: 'order', slots: [{ slot: 'item', value: other }] }],
      errors: [],
      tokens: [],
    });
    const next = step(state, 'en kaka', { parse: reorder, content });
    expect(next.order).toEqual([{ nounId: other, quantity: 1 }]);
  });

  it('never sells out the last available item', () => {
    const single = { ...cafeScenario, menu: [{ nounId: item, price: 30, available: true }] };
    const outcomes = seeds.map((seed) => {
      const state = startRound(single, rngFromSeed(seed), content);
      const ordered = {
        ...state,
        order: [{ nounId: item, quantity: 1 }],
        turns: [...state.turns, { speaker: 'learner' as const, text: 'x' }],
      };
      return afterOrder(ordered, [item], content, () => []);
    });
    expect(outcomes.every((o) => o === undefined || o.round.menu.every((m) => m.available))).toBe(
      true,
    );
  });
});

describe('twists option', () => {
  const orderingWith = (seed: string, twists: Twists | undefined, c: Content = content) => {
    const greeted = step(startRound(cafeScenario, rngFromSeed(seed), c), 'hej', {
      parse,
      content: c,
    });
    return step(greeted, 'en kanelbulle', { parse: orderParse, content: c, twists });
  };

  it('parses known values and treats anything else as not set', () => {
    expect(twistFromValue('off')).toBe('off');
    expect(twistFromValue('out-of-stock')).toBe('out-of-stock');
    expect(twistFromValue('milk')).toBe('milk');
    expect(twistFromValue('nope')).toBeUndefined();
    expect(twistFromValue(null)).toBeUndefined();
  });

  it('"off" never enters a branch on any of 200 seeds', () => {
    for (const seed of seeds.slice(0, 200)) {
      const state = orderingWith(seed, 'off');
      expect(state.beat).toBe('pay');
      expect(state.round.menu.every((m) => m.available)).toBe(true);
    }
  });

  it('an unknown/unset twist keeps the random behaviour', () => {
    const beats = new Set(seeds.map((s) => orderingWith(s, undefined).beat));
    expect(beats.size).toBeGreaterThan(1);
  });

  it.each(['here-or-togo', 'anything-else'])('forces the %s branch on every seed', (beat) => {
    for (const seed of seeds.slice(0, 200)) {
      expect(orderingWith(seed, beat as Twists).beat).toBe(beat);
    }
  });

  it.each(['size', 'milk'])('forces %s when a hot drink is ordered, else skips it', (beat) => {
    for (const seed of seeds.slice(0, 100)) {
      expect(orderingWith(seed, beat as Twists, drinkContent).beat).toBe(beat);
      expect(orderingWith(seed, beat as Twists).beat).toBe('pay');
    }
  });

  it('forces out-of-stock on every seed where the round stays solvable', () => {
    const fired = seeds
      .slice(0, 200)
      .map((s) => orderingWith(s, 'out-of-stock'))
      .filter((s) => s.beat === 'order');
    expect(fired.length).toBeGreaterThan(100);
    expect(fired.every((s) => s.round.menu.some((m) => !m.available))).toBe(true);
  });

  it('forces only after the first order, so a forced anything-else cannot loop', () => {
    const asked = orderingWith('T0', 'anything-else');
    const again = step(asked, 'ja', { parse, content, twists: 'anything-else' });
    expect(again.beat).toBe('order');
    const second = step(again, 'en kanelbulle', {
      parse: orderParse,
      content,
      twists: 'anything-else',
    });
    expect(second.beat).toBe('pay');
  });
});

describe('twist-forced outcomes do not depend on content size', () => {
  const extra: Content = {
    ...content,
    lines: [
      ...content.lines,
      line('size-2', 'size'),
      line('more-2', 'anything-else'),
      line('here-2', 'here-or-togo'),
      line('oos-2', 'out-of-stock', 'Slut: {item}.', 'Out: {item}.'),
    ],
  };
  const outcome = (twists: Twists, c: Content) =>
    seeds.slice(0, 50).map((seed) => {
      const greeted = step(startRound(cafeScenario, rngFromSeed(seed), c), 'hej', {
        parse,
        content: c,
      });
      const s = step(greeted, 'en kanelbulle', { parse: orderParse, content: c, twists });
      return [s.beat, s.order.length, s.round.menu.filter((m) => !m.available).length];
    });

  it.each(['off', 'out-of-stock', 'anything-else', 'here-or-togo'] as const)(
    'adding verified barista lines leaves "%s" outcomes unchanged',
    (twists) => {
      expect(outcome(twists, extra)).toEqual(outcome(twists, content));
    },
  );
});
