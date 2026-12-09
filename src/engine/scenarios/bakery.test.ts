import { describe, expect, it } from 'vitest';
import { loadContent } from '../../content/load';
import { parse } from '../../parser/parse';
import { evaluateGoal } from '../../grading/goal';
import { isSolvable } from '../goals';
import { rngFromSeed } from '../rng';
import { startRound, step } from '../round';
import { bakeryScenario } from './bakery';
import { scenarioEntries, scenarioFor } from './index';

const { content } = loadContent();
const categoryOf = new Map(content.nouns.map((n) => [n.id, n.category]));
const deps = { parse, content };
const lines = (beat: string) =>
  content.lines.filter((l) => l.scenario === 'bakery' && l.beat === beat);

describe('bakery registration', () => {
  it('is on the picker as available, resolved through the registry only', () => {
    const entry = scenarioEntries.find((e) => e.id === 'bakery');
    expect(entry?.status).toBe('available');
    expect(scenarioFor('bakery')).toBe(bakeryScenario);
    expect(scenarioFor('cafe')?.id).toBe('cafe');
    expect(scenarioFor('nonexistent')).toBeUndefined();
  });
});

describe('bakery menu and goal', () => {
  it('uses only known nouns with whole-kronor prices, all in stock', () => {
    const ids = bakeryScenario.menu.map((m) => m.nounId);
    expect(new Set(ids).size).toBe(ids.length);
    for (const m of bakeryScenario.menu) {
      expect(categoryOf.has(m.nounId)).toBe(true);
      expect(Number.isInteger(m.price)).toBe(true);
      expect(m.available).toBe(true);
    }
    for (const id of ['limpa', 'formbrod', 'baguette', 'fralla', 'kanelbulle']) {
      expect(ids).toContain(id);
    }
  });

  it('has a solvable goal', () => {
    expect(isSolvable(bakeryScenario.menu, bakeryScenario.goal, categoryOf)).toBe(true);
  });

  it('stays solvable when any single item is sold out', () => {
    for (const gone of bakeryScenario.menu) {
      const menu = bakeryScenario.menu.map((m) =>
        m.nounId === gone.nounId ? { ...m, available: false } : m,
      );
      expect(isSolvable(menu, bakeryScenario.goal, categoryOf)).toBe(true);
    }
  });
});

describe('bakery lines', () => {
  it.each([
    'greet',
    'order-prompt',
    'anything-else',
    'total',
    'pay-prompt',
    'bye',
    'not-understood',
  ])('has at least 2 glossed verified variants for beat %s', (beat) => {
    const found = lines(beat).filter((l) => l.confidence === 'verified');
    expect(found.length).toBeGreaterThanOrEqual(2);
    for (const l of found) expect(l.glossEn.length).toBeGreaterThan(0);
  });

  it('has verified answers for have/price questions and the sold-out twist', () => {
    for (const beat of ['answer-have-yes', 'answer-have-no', 'answer-price', 'out-of-stock']) {
      expect(lines(beat).some((l) => l.confidence === 'verified')).toBe(true);
    }
  });
});

describe('bakery round', () => {
  const play = (seed: string, twists: 'off' | 'out-of-stock') => {
    const d = { ...deps, twists };
    const s0 = startRound(bakeryScenario, rngFromSeed(seed), content);
    const s1 = step(s0, 'Hej', d);
    return step(s1, 'Jag vill ha tre kanelbullar och ett formbröd', d);
  };

  it('plays a full round with twists off and meets the goal', () => {
    const afterOrder = play('B4K3', 'off');
    expect(afterOrder.beat).toBe('pay');
    expect(afterOrder.order).toEqual([
      { nounId: 'kanelbulle', quantity: 3 },
      { nounId: 'formbrod', quantity: 1 },
    ]);
    const done = step(afterOrder, 'Jag betalar med kort', { ...deps, twists: 'off' });
    expect(done.status).toBe('completed');
    const evaluation = evaluateGoal(done.round, done.order, 'kort', categoryOf);
    expect(evaluation.problems).toEqual([]);
    expect(evaluation.success).toBe(true);
  });

  it('forced sold-out twist uses the verified bakery line with the definite plural', () => {
    const s = play('B4K3', 'out-of-stock');
    expect(s.round.menu.filter((m) => !m.available)).toHaveLength(1);
    expect(s.turns.at(-1)?.text).toMatch(/^Tyvärr, .+ är slut\.$/);
    expect(isSolvable(s.round.menu, s.round.goal, categoryOf)).toBe(true);
  });
});
