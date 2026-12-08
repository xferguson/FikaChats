/**
 * Constrained goals as data: requirements (category + quantity) and a budget.
 * Pure helpers to build the English brief and to check solvability / an order.
 */
import type { Goal, GoalRequirement, ItemCategory, MenuItem, OrderLine } from './types';

export type CategoryOf = ReadonlyMap<string, ItemCategory | undefined>;

export interface GoalTemplate {
  readonly requirements: readonly GoalRequirement[];
  /** English audience phrase, e.g. "for you and a friend". */
  readonly forEn: string;
}

/** Goal shapes. Extend by adding a template; the generator picks any that the menu can satisfy. */
export const GOAL_TEMPLATES: readonly GoalTemplate[] = [
  {
    requirements: [
      { category: 'hot-drink', quantity: 2 },
      { category: 'sweet', quantity: 2 },
    ],
    forEn: 'for you and a friend',
  },
  {
    requirements: [
      { category: 'hot-drink', quantity: 1 },
      { category: 'sweet', quantity: 1 },
    ],
    forEn: 'for yourself',
  },
  {
    requirements: [
      { category: 'cold-drink', quantity: 2 },
      { category: 'sweet', quantity: 2 },
    ],
    forEn: 'for you and a friend',
  },
  {
    requirements: [
      { category: 'cold-drink', quantity: 1 },
      { category: 'savoury', quantity: 1 },
    ],
    forEn: 'for yourself',
  },
  {
    requirements: [
      { category: 'hot-drink', quantity: 2 },
      { category: 'savoury', quantity: 1 },
      { category: 'sweet', quantity: 1 },
    ],
    forEn: 'for you and a friend',
  },
];

const PHRASES: Readonly<Record<ItemCategory, readonly [one: string, many: string]>> = {
  'hot-drink': ['a hot drink', 'hot drinks'],
  'cold-drink': ['a cold drink', 'cold drinks'],
  sweet: ['something sweet', 'sweet things'],
  savoury: ['something savoury', 'savoury things'],
};

const NUMBER_WORDS: readonly string[] = ['zero', 'one', 'two', 'three', 'four', 'five'];

const phraseFor = ({ category, quantity }: GoalRequirement): string => {
  const [one, many] = PHRASES[category];
  return quantity === 1 ? one : `${NUMBER_WORDS[quantity] ?? String(quantity)} ${many}`;
};

const joinEn = (parts: readonly string[]): string =>
  parts.length <= 1
    ? (parts[0] ?? '')
    : `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1] ?? ''}`;

export const buildGoal = (
  template: GoalTemplate,
  budget: number,
): Required<Pick<Goal, 'briefEn' | 'budget' | 'requirements'>> => ({
  briefEn: `You have ${budget} kr. Get ${joinEn(template.requirements.map(phraseFor))} ${template.forEn}.`,
  budget,
  requirements: template.requirements,
});

const cheapestIn = (
  menu: readonly MenuItem[],
  category: ItemCategory,
  categoryOf: CategoryOf,
): number | undefined => {
  const prices = menu
    .filter((m) => m.available && categoryOf.get(m.nounId) === category)
    .map((m) => m.price);
  return prices.length === 0 ? undefined : Math.min(...prices);
};

/** Cheapest total that meets every requirement, or undefined if a category is unavailable. */
export const cheapestCost = (
  menu: readonly MenuItem[],
  goal: Goal,
  categoryOf: CategoryOf,
): number | undefined => {
  let total = 0;
  for (const r of goal.requirements ?? []) {
    const price = cheapestIn(menu, r.category, categoryOf);
    if (price === undefined) return undefined;
    total += price * r.quantity;
  }
  return total;
};

export const isSolvable = (
  menu: readonly MenuItem[],
  goal: Goal,
  categoryOf: CategoryOf,
): boolean => {
  const cost = cheapestCost(menu, goal, categoryOf);
  return cost !== undefined && (goal.budget === undefined || cost <= goal.budget);
};

/** Does this order meet every requirement without exceeding the budget? */
export const satisfies = (
  order: readonly OrderLine[],
  menu: readonly MenuItem[],
  goal: Goal,
  categoryOf: CategoryOf,
): boolean => {
  const counts = new Map<ItemCategory, number>();
  let total = 0;
  for (const line of order) {
    const item = menu.find((m) => m.nounId === line.nounId && m.available);
    const category = categoryOf.get(line.nounId);
    if (!item || !category) return false;
    total += item.price * line.quantity;
    counts.set(category, (counts.get(category) ?? 0) + line.quantity);
  }
  if (goal.budget !== undefined && total > goal.budget) return false;
  return (goal.requirements ?? []).every((r) => (counts.get(r.category) ?? 0) >= r.quantity);
};
