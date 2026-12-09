/**
 * Procedural round generation: an 8-10 item menu with realistic prices and a solvable,
 * constrained goal. Pure and deterministic: all randomness comes from the passed RNG.
 */
import type { Content } from '../content/validate';
import { buildGoal, cheapestCost, GOAL_TEMPLATES, type GoalTemplate } from './goals';
import { nextFloat } from './rng';
import type { ItemCategory, MenuItem, RngState, Round } from './types';

export const MIN_MENU = 8;
export const MAX_MENU = 10;
const SCENARIO_ID = 'cafe';

/** Realistic café price ranges in kr (inclusive), by category. */
const PRICE_RANGE: Readonly<Record<ItemCategory, readonly [number, number]>> = {
  'hot-drink': [30, 45],
  'cold-drink': [25, 40],
  sweet: [25, 45],
  savoury: [45, 85],
};

/** Spare kronor on top of the cheapest solution, in steps of 5. */
const SLACK_STEPS = [2, 3, 4, 5, 6, 7, 8] as const;

type R<T> = readonly [value: T, next: RngState];

const int = (rng: RngState, lo: number, hi: number): R<number> => {
  const [f, next] = nextFloat(rng);
  return [lo + Math.floor(f * (hi - lo + 1)), next];
};

const shuffle = <T>(rng: RngState, items: readonly T[]): R<readonly T[]> => {
  const out = [...items];
  let state = rng;
  for (let i = out.length - 1; i > 0; i--) {
    const [j, next] = int(state, 0, i);
    state = next;
    const a = out[i];
    const b = out[j];
    if (a !== undefined && b !== undefined) {
      out[i] = b;
      out[j] = a;
    }
  }
  return [out, state];
};

interface Candidate {
  readonly id: string;
  readonly category: ItemCategory;
}

const categorised = (content: Content): readonly Candidate[] =>
  content.nouns.flatMap((n) => (n.category ? [{ id: n.id, category: n.category }] : []));

const feasible = (template: GoalTemplate, pool: readonly Candidate[]): boolean =>
  template.requirements.every((r) => pool.some((c) => c.category === r.category));

/** Generates a round, or undefined if content cannot support a valid menu and goal. */
export const generateRound = (
  rng: RngState,
  content: Content,
): Omit<Round, 'beats'> | undefined => {
  const pool = categorised(content);
  if (pool.length < MIN_MENU) return undefined;

  const [templates, r1] = shuffle(
    rng,
    GOAL_TEMPLATES.filter((t) => feasible(t, pool)),
  );
  const template = templates[0];
  if (!template) return undefined;

  // One item per required category guarantees the goal is satisfiable; then fill up.
  let state = r1;
  const chosen: Candidate[] = [];
  for (const { category } of template.requirements) {
    const [options, next] = shuffle(
      state,
      pool.filter((c) => c.category === category && !chosen.includes(c)),
    );
    state = next;
    const first = options[0];
    if (first) chosen.push(first);
  }
  const [target, r2] = int(state, MIN_MENU, Math.min(MAX_MENU, pool.length));
  const [rest, r3] = shuffle(
    r2,
    pool.filter((c) => !chosen.includes(c)),
  );
  const [shuffledMenu, r4] = shuffle(r3, [...chosen, ...rest.slice(0, target - chosen.length)]);

  let priceState = r4;
  const menu: MenuItem[] = [];
  for (const c of shuffledMenu) {
    const [lo, hi] = PRICE_RANGE[c.category];
    const [price, next] = int(priceState, lo, hi);
    priceState = next;
    menu.push({ nounId: c.id, price, available: true });
  }

  const categoryOf = new Map(pool.map((c) => [c.id, c.category]));
  const cost = cheapestCost(menu, buildGoal(template, 0), categoryOf);
  if (cost === undefined) return undefined;
  const [steps] = shuffle(priceState, SLACK_STEPS);
  const budget = Math.ceil(cost / 5) * 5 + 5 * (steps[0] ?? 2);

  return { scenarioId: SCENARIO_ID, seed: rng.seed, menu, goal: buildGoal(template, budget) };
};
