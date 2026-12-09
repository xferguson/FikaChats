/**
 * RNG-driven dialogue branches (T3.2): after the learner's order the barista may ask a clarifying
 * question (size, milk, here or to go, anything else?), or the ordered item may be sold out.
 *
 * Pure and deterministic: every decision uses `rngAt(seed, turns.length)`. Barista text is looked
 * up through the injected `say` function (content lines selected by beat), so this module never
 * hand-types Swedish. Extend by adding an entry to `BRANCHES` plus a pattern file and line files.
 */
import type { Content } from '../../content/validate';
import type { Parse } from '../../parser/types';
import { isSolvable } from '../goals';
import { escalate } from '../misses';
import { nextFloat, pick, rngAt } from '../rng';
import type {
  ItemCategory,
  MenuItem,
  OrderLine,
  ParsedIntent,
  RngState,
  RoundState,
  Turn,
} from '../types';

/** Barista line for a beat (content-driven), supplied by the dialogue state machine. */
export type Say = (beat: string, rng: RngState) => readonly Turn[];

export interface BranchDeps {
  readonly parse: Parse;
  readonly content: Content;
}

interface BranchContext {
  readonly order: readonly OrderLine[];
  readonly categoryOf: ReadonlyMap<string, ItemCategory | undefined>;
  readonly turnCount: number;
}

export interface Branch {
  /** Dialogue beat (also the key of the barista question lines). */
  readonly beat: string;
  /** Intent the learner's answer must express. */
  readonly intent: string;
  readonly applies: (ctx: BranchContext) => boolean;
  /** Beat to continue with after an understood answer. */
  readonly next: (answer: ParsedIntent) => string;
}

const ORDER_BEAT = 'order';
const PAY_BEAT = 'pay';
const OUT_OF_STOCK_BEAT = 'out-of-stock';
const ITEM_PLACEHOLDER = '{item}';

/** Chance that a question is asked after an order, and that an ordered item is sold out. */
const BRANCH_CHANCE = 0.5;
const OUT_OF_STOCK_CHANCE = 0.25;
/** "Anything else?" is not asked once the conversation is long, so rounds always converge. */
const MAX_TURNS_FOR_MORE = 10;
/** Answers to "anything else?" that mean no. */
const NO_ANSWERS: readonly string[] = ['nej', 'allt'];

/**
 * Twist control (T6.1): `off` disables every random branch; a branch id forces exactly that
 * branch after the first accepted order (when its preconditions hold). Undefined = random.
 */
export type Twists =
  'off' | typeof OUT_OF_STOCK_BEAT | 'size' | 'milk' | 'here-or-togo' | 'anything-else';

const TWIST_VALUES: readonly string[] = [
  'off',
  OUT_OF_STOCK_BEAT,
  'size',
  'milk',
  'here-or-togo',
  'anything-else',
];

/** Total: unknown or missing values mean "not set". */
export const twistFromValue = (value: string | null | undefined): Twists | undefined =>
  value !== null && value !== undefined && TWIST_VALUES.includes(value)
    ? (value as Twists)
    : undefined;

const isFirstOrder = (state: RoundState): boolean =>
  state.turns.filter(
    (t) =>
      t.speaker === 'learner' &&
      t.parse?.kind === 'understood' &&
      t.parse.intents.some((i) => i.intent === 'order'),
  ).length <= 1;

const hasCategory = (ctx: BranchContext, category: ItemCategory): boolean =>
  ctx.order.some((l) => ctx.categoryOf.get(l.nounId) === category);

const goTo = (beat: string) => () => beat;

export const BRANCHES: readonly Branch[] = [
  {
    beat: 'size',
    intent: 'size',
    applies: (ctx) => hasCategory(ctx, 'hot-drink') || hasCategory(ctx, 'cold-drink'),
    next: goTo(PAY_BEAT),
  },
  {
    beat: 'milk',
    intent: 'milk',
    applies: (ctx) => hasCategory(ctx, 'hot-drink'),
    next: goTo(PAY_BEAT),
  },
  { beat: 'here-or-togo', intent: 'here-or-togo', applies: () => true, next: goTo(PAY_BEAT) },
  {
    beat: 'anything-else',
    intent: 'yes-no',
    applies: (ctx) => ctx.turnCount < MAX_TURNS_FOR_MORE,
    next: (answer) =>
      answer.slots.some((s) => s.slot === 'answer' && NO_ANSWERS.includes(s.value))
        ? PAY_BEAT
        : ORDER_BEAT,
  },
];

export const isBranchBeat = (beat: string): boolean => BRANCHES.some((b) => b.beat === beat);

const categoryMap = (content: Content): ReadonlyMap<string, ItemCategory | undefined> =>
  new Map(content.nouns.map((n) => [n.id, n.category]));

/** The out-of-stock barista line with the noun's definite plural (or singular) from content. */
const outOfStockTurns = (
  say: Say,
  content: Content,
  nounId: string,
  rng: RngState,
): readonly Turn[] => {
  const noun = content.nouns.find((n) => n.id === nounId);
  const form = noun?.forms.defPl ?? noun?.forms.defSg;
  if (noun === undefined || form === undefined) return [];
  return say(OUT_OF_STOCK_BEAT, rng).map((t) => ({
    ...t,
    text: t.text.replace(ITEM_PLACEHOLDER, form),
    ...(t.glossEn === undefined
      ? {}
      : { glossEn: t.glossEn.replace(ITEM_PLACEHOLDER, noun.glossEn) }),
  }));
};

const soldOut = (
  state: RoundState,
  added: readonly string[],
  content: Content,
  say: Say,
  rng: RngState,
  forced: boolean,
): RoundState | undefined => {
  const [f, r1] = nextFloat(rng);
  if (!forced && f >= OUT_OF_STOCK_CHANCE) return undefined;
  const candidates = added.filter((id) =>
    state.round.menu.some((m) => m.nounId === id && m.available),
  );
  const [chosen, r2] = pick(r1, candidates);
  if (chosen === undefined) return undefined;

  const menu: readonly MenuItem[] = state.round.menu.map((m) =>
    m.nounId === chosen ? { ...m, available: false } : m,
  );
  const stillOrderable = menu.some((m) => m.available);
  if (!stillOrderable || !isSolvable(menu, state.round.goal, categoryMap(content)))
    return undefined;

  const turns = outOfStockTurns(say, content, chosen, r2);
  if (turns.length === 0) return undefined;
  return {
    ...state,
    round: { ...state.round, menu },
    beat: ORDER_BEAT,
    order: state.order.filter((l) => l.nounId !== chosen),
    misses: 0,
    turns: [...state.turns, ...turns],
  };
};

const askQuestion = (
  state: RoundState,
  content: Content,
  say: Say,
  rng: RngState,
  forcedBeat: string | undefined,
): RoundState | undefined => {
  const [f, r1] = nextFloat(rng);
  if (forcedBeat === undefined && f >= BRANCH_CHANCE) return undefined;
  const ctx: BranchContext = {
    order: state.order,
    categoryOf: categoryMap(content),
    turnCount: state.turns.length,
  };
  const [branch, r2] = pick(
    r1,
    BRANCHES.filter((b) => b.applies(ctx) && (forcedBeat === undefined || b.beat === forcedBeat)),
  );
  if (branch === undefined) return undefined;
  const turns = say(branch.beat, r2);
  if (turns.length === 0) return undefined;
  return { ...state, beat: branch.beat, misses: 0, turns: [...state.turns, ...turns] };
};

/**
 * Called when an order was just accepted. `state` already holds the new order and the learner
 * turn; `added` lists the item ids that this utterance newly added. Returns the state to continue
 * from when a branch fires (out-of-stock or a clarifying question), else undefined (go to pay).
 */
export const afterOrder = (
  state: RoundState,
  added: readonly string[],
  content: Content,
  say: Say,
  twists?: Twists,
): RoundState | undefined => {
  if (twists === 'off') return undefined;
  const rng = rngAt(state.round.seed, state.turns.length);
  const [, next] = nextFloat(rng);
  if (twists === undefined) {
    return (
      soldOut(state, added, content, say, rng, false) ??
      askQuestion(state, content, say, next, undefined)
    );
  }
  if (!isFirstOrder(state)) return undefined;
  return twists === OUT_OF_STOCK_BEAT
    ? soldOut(state, added, content, say, rng, true)
    : askQuestion(state, content, say, next, twists);
};

/** Handles the learner's answer to a clarifying question. */
export const stepBranch = (
  state: RoundState,
  input: string,
  deps: BranchDeps,
  say: Say,
): RoundState => {
  const branch = BRANCHES.find((b) => b.beat === state.beat);
  if (!branch) return state;
  const rng = rngAt(state.round.seed, state.turns.length);
  const parsed = deps.parse(input.trim(), {
    content: deps.content,
    expectedIntents: [branch.intent],
  });
  const learner: Turn = { speaker: 'learner', text: input.trim(), parse: parsed };
  const answer =
    parsed.kind === 'understood'
      ? parsed.intents.find((i) => i.intent === branch.intent)
      : undefined;
  if (!answer) {
    const misses = state.misses + 1;
    return {
      ...state,
      misses,
      turns: [
        ...state.turns,
        learner,
        ...escalate(misses, state.beat, deps.content, rng, state.round.scenarioId),
      ],
    };
  }
  const next = branch.next(answer);
  return {
    ...state,
    beat: next,
    misses: 0,
    turns: [...state.turns, learner, ...say(next, rng)],
  };
};
