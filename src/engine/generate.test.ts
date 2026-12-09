import { describe, expect, it } from 'vitest';
import { validateContentFiles } from '../content/validate';
import { generateRound } from './generate';
import { cheapestCost, isSolvable, satisfies } from './goals';
import { rngFromSeed, seedFromNumber } from './rng';

const files = import.meta.glob<unknown>('/content/**/*.json', { eager: true, import: 'default' });
const { content } = validateContentFiles(
  Object.fromEntries(Object.entries(files).map(([path, value]) => [path.slice(1), value])),
);
const categoryOf = new Map(content.nouns.map((n) => [n.id, n.category]));
const gen = (seed: string) => generateRound(rngFromSeed(seed), content);

describe('generateRound', () => {
  it('is deterministic per seed', () => {
    expect(gen('K7Q2')).toEqual(gen('K7Q2'));
    expect(gen('K7Q2')).toBeDefined();
  });

  it('varies across seeds', () => {
    const menus = new Set(
      Array.from({ length: 30 }, (_, i) => JSON.stringify(gen(seedFromNumber(i))?.menu)),
    );
    expect(menus.size).toBeGreaterThan(5);
  });

  it('records the seed and scenario on the round', () => {
    const round = gen('ABCD');
    expect(round?.seed).toBe('ABCD');
    expect(round?.scenarioId).toBe('cafe');
  });

  it('has 8-10 distinct, categorised, realistically priced items', () => {
    for (let i = 0; i < 200; i++) {
      const round = gen(seedFromNumber(i));
      expect(round).toBeDefined();
      const menu = round?.menu ?? [];
      expect(menu.length).toBeGreaterThanOrEqual(8);
      expect(menu.length).toBeLessThanOrEqual(10);
      expect(new Set(menu.map((m) => m.nounId)).size).toBe(menu.length);
      for (const item of menu) {
        expect(categoryOf.get(item.nounId)).toBeDefined();
        expect(Number.isInteger(item.price)).toBe(true);
        expect(item.price).toBeGreaterThanOrEqual(10);
        expect(item.price).toBeLessThanOrEqual(100);
      }
    }
  });

  it('gives a machine-checkable goal: requirements, budget and brief', () => {
    const goal = gen('K7Q2')?.goal;
    expect(goal?.requirements?.length).toBeGreaterThan(0);
    expect(goal?.budget).toBeGreaterThan(0);
    expect(goal?.briefEn).toContain(`${goal?.budget} kr`);
    for (const r of goal?.requirements ?? []) expect(r.quantity).toBeGreaterThan(0);
  });

  it('every goal is solvable within budget (500 seeds)', () => {
    for (let i = 0; i < 500; i++) {
      const round = gen(seedFromNumber(i));
      expect(round).toBeDefined();
      if (!round) continue;
      expect(isSolvable(round.menu, round.goal, categoryOf)).toBe(true);
    }
  });

  it('returns undefined rather than throwing when content cannot support a round', () => {
    expect(generateRound(rngFromSeed('X'), { ...content, nouns: [] })).toBeUndefined();
  });
});

describe('goals', () => {
  const menu = [
    { nounId: 'a', price: 30, available: true },
    { nounId: 'b', price: 20, available: true },
    { nounId: 'c', price: 10, available: false },
  ];
  const cats = new Map<string, 'hot-drink' | 'sweet'>([
    ['a', 'hot-drink'],
    ['b', 'sweet'],
    ['c', 'sweet'],
  ]);
  const goal = {
    briefEn: '',
    budget: 100,
    requirements: [
      { category: 'hot-drink' as const, quantity: 2 },
      { category: 'sweet' as const, quantity: 2 },
    ],
  };
  const order = (a: number, b: number) => [
    { nounId: 'a', quantity: a },
    { nounId: 'b', quantity: b },
  ];

  it('computes the cheapest cost over available items only', () => {
    expect(cheapestCost(menu, goal, cats)).toBe(100);
  });

  it('is unsolvable when over budget', () => {
    expect(isSolvable(menu, { ...goal, budget: 99 }, cats)).toBe(false);
  });

  it('checks an order against the requirements and budget', () => {
    expect(satisfies(order(2, 2), menu, goal, cats)).toBe(true);
    expect(satisfies(order(2, 0), menu, goal, cats)).toBe(false);
    expect(satisfies(order(2, 3), menu, goal, cats)).toBe(false);
  });
});

describe('generateRound edge cases', () => {
  const categorisedNouns = content.nouns.filter((n) => n.category !== undefined);

  it('returns undefined when fewer than 5 nouns are categorised', () => {
    expect(
      generateRound(rngFromSeed('X'), { ...content, nouns: categorisedNouns.slice(0, 4) }),
    ).toBeUndefined();
  });

  it('returns undefined when no goal template fits the available categories', () => {
    const onlyDrinks = categorisedNouns.map((n) => ({ ...n, category: 'cold-drink' as const }));
    expect(generateRound(rngFromSeed('X'), { ...content, nouns: onlyDrinks })).toBeUndefined();
  });

  it('uses every category when all are present', () => {
    const rich = categorisedNouns.map((n, i) => ({
      ...n,
      category: (['hot-drink', 'cold-drink', 'sweet', 'savoury'] as const)[i % 4],
    }));
    const kinds = new Set<string>();
    for (let i = 0; i < 100; i++) {
      const round = generateRound(rngFromSeed(seedFromNumber(i)), { ...content, nouns: rich });
      expect(round).toBeDefined();
      for (const r of round?.goal.requirements ?? []) kinds.add(r.category);
    }
    expect(kinds.size).toBe(4);
  });
});

describe('goals edge cases', () => {
  const menu = [{ nounId: 'a', price: 30, available: true }];
  const cats = new Map<string, 'sweet'>([['a', 'sweet']]);

  it('treats a goal without requirements or budget as trivially solvable', () => {
    expect(isSolvable(menu, { briefEn: '' }, cats)).toBe(true);
  });

  it('is unsolvable when a required category is missing from the menu', () => {
    const goal = { briefEn: '', requirements: [{ category: 'savoury' as const, quantity: 1 }] };
    expect(cheapestCost(menu, goal, cats)).toBeUndefined();
    expect(isSolvable(menu, goal, cats)).toBe(false);
  });

  it('rejects orders with unknown or uncategorised items', () => {
    expect(satisfies([{ nounId: 'zzz', quantity: 1 }], menu, { briefEn: '' }, cats)).toBe(false);
    const noCat = new Map<string, undefined>([['a', undefined]]);
    expect(satisfies([{ nounId: 'a', quantity: 1 }], menu, { briefEn: '' }, noCat)).toBe(false);
  });

  it('accepts any budget when none is set', () => {
    expect(satisfies([{ nounId: 'a', quantity: 9 }], menu, { briefEn: '' }, cats)).toBe(true);
  });
});
