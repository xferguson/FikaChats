/**
 * Layer 1, "did it work?": payment and goal evaluation. Pure and deterministic.
 * Independent of grammar (layer 2): it sees only the order and the payment, never parse errors.
 * The price line is a content template (`total`, `price`, `price-one` beats), so number
 * agreement ("1 krona" vs "74 kronor") lives in content, not code.
 */
import type { Content } from '../content/validate';
import type { CategoryOf } from '../engine/goals';
import { pick } from '../engine/rng';
import type { ItemCategory, OrderLine, RngState, Round, Turn } from '../engine/types';

export type GoalProblem = 'no-payment' | 'over-budget' | 'missing-category';

export interface GoalEvaluation {
  readonly success: boolean;
  /** Total price of the available items ordered, in whole kronor. */
  readonly total: number;
  readonly problems: readonly GoalProblem[];
}

const TOTAL_BEAT = 'total';
const PRICE_BEAT = 'price';
const PRICE_ONE_BEAT = 'price-one';
const PRICE_SLOT = '{price}';

const availablePrice = (round: Round, nounId: string): number | undefined =>
  round.menu.find((m) => m.nounId === nounId && m.available)?.price;

export const orderTotal = (round: Round, order: readonly OrderLine[]): number =>
  order.reduce((sum, l) => sum + (availablePrice(round, l.nounId) ?? 0) * l.quantity, 0);

/** Did the learner pay (any method) and does the order meet the goal within budget? */
export const evaluateGoal = (
  round: Round,
  order: readonly OrderLine[],
  paymentMethod: string | undefined,
  categoryOf: CategoryOf,
): GoalEvaluation => {
  const total = orderTotal(round, order);
  const counts = new Map<ItemCategory, number>();
  for (const l of order) {
    const category = categoryOf.get(l.nounId);
    if (category === undefined || availablePrice(round, l.nounId) === undefined) continue;
    counts.set(category, (counts.get(category) ?? 0) + l.quantity);
  }
  const problems: GoalProblem[] = [];
  if (paymentMethod === undefined || paymentMethod === '') problems.push('no-payment');
  const { budget, requirements = [] } = round.goal;
  if (budget !== undefined && total > budget) problems.push('over-budget');
  if (requirements.some((r) => (counts.get(r.category) ?? 0) < r.quantity))
    problems.push('missing-category');
  return { success: problems.length === 0, total, problems };
};

const lineFor = (
  content: Content,
  scenarioId: string,
  beat: string,
  rng: RngState,
): { readonly sv: string; readonly glossEn: string } | undefined =>
  pick(
    rng,
    content.lines.filter((l) => l.scenario === scenarioId && l.beat === beat),
  )[0];

const fill = (text: string, phrase: string): string => text.replaceAll(PRICE_SLOT, phrase);

/**
 * The barista's price line from the `total` content template. `{price}` is filled from the
 * `price` / `price-one` templates ("74 kronor" / "1 krona"), so number agreement is content.
 * If no price template is available the bare digits are used.
 */
export const totalLine = (
  content: Content,
  scenarioId: string,
  price: number,
  rng: RngState,
): Turn | undefined => {
  const unit = lineFor(content, scenarioId, price === 1 ? PRICE_ONE_BEAT : PRICE_BEAT, rng);
  const digits = String(price);
  const phrase = unit ? fill(unit.sv, digits) : digits;
  const phraseEn = unit ? fill(unit.glossEn, digits) : digits;
  const chosen = lineFor(content, scenarioId, TOTAL_BEAT, rng);
  return chosen
    ? {
        speaker: 'barista',
        text: fill(chosen.sv, phrase),
        glossEn: fill(chosen.glossEn, phraseEn),
      }
    : undefined;
};
