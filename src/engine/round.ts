/**
 * Dialogue state machine. Pure: parsing is injected, randomness comes from the seeded RNG,
 * time is passed in. Barista line text comes from content (`lines`), selected by beat.
 */
import type { Content } from '../content/validate';
import type { Parse } from '../parser/types';
import { evaluateGoal, orderTotal, totalLine } from '../grading/goal';
import { afterOrder, isBranchBeat, stepBranch, type Twists } from './branches/branches';
import type { CategoryOf } from './goals';
import { answerQuestion, QUESTION_INTENTS } from './questions';
import { escalate } from './misses';
import { pick, rngAt } from './rng';
import type {
  GrammarError,
  Goal,
  MenuItem,
  OrderLine,
  ParsedIntent,
  RngState,
  RoundResult,
  RoundState,
  Turn,
} from './types';

export interface ScenarioBeat {
  readonly beat: string;
  /** Intent the learner must express to leave this beat. */
  readonly intent: string;
  /** Content beat holding the barista line that opens this beat (defaults to `beat`). */
  readonly line?: string;
}

export interface Scenario {
  readonly id: string;
  readonly menu: readonly MenuItem[];
  readonly goal: Goal;
}

export interface StepDeps {
  readonly parse: Parse;
  readonly content: Content;
  /** Twist control from the shell (`?twists=`); undefined keeps the random behaviour. */
  readonly twists?: Twists | undefined;
}

/** The café dialogue flow. After the last beat the round completes. */
export const CAFE_BEATS: readonly ScenarioBeat[] = [
  { beat: 'greet', intent: 'greet' },
  { beat: 'order', intent: 'order', line: 'order-prompt' },
  { beat: 'pay', intent: 'pay', line: 'pay-prompt' },
];

const CLOSING_BEAT = 'bye';
const DONE_BEAT = 'done';
const ORDER_INTENT = 'order';
const ITEM_SLOT = 'item';

/** Content beat whose lines open the given dialogue beat. */
const lineBeat = (beat: string): string => CAFE_BEATS.find((b) => b.beat === beat)?.line ?? beat;

const PAY_BEAT = 'pay';

const baristaTurn = (
  content: Content,
  scenarioId: string,
  beat: string,
  rng: RngState,
  /** The ordered total, stated before the pay prompt (pay beat only). */
  total?: number,
): readonly Turn[] => {
  const totalTurn =
    beat === PAY_BEAT && total !== undefined
      ? totalLine(content, scenarioId, total, rng)
      : undefined;
  const candidates = content.lines.filter(
    (l) => l.scenario === scenarioId && l.beat === lineBeat(beat),
  );
  const [chosen] = pick(rng, candidates);
  const prompt: readonly Turn[] = chosen
    ? [{ speaker: 'barista', text: chosen.sv, glossEn: chosen.glossEn }]
    : [];
  return totalTurn ? [totalTurn, ...prompt] : prompt;
};

export const startRound = (scenario: Scenario, rng: RngState, content: Content): RoundState => {
  const first = CAFE_BEATS[0]?.beat ?? DONE_BEAT;
  return {
    round: { scenarioId: scenario.id, seed: rng.seed, menu: scenario.menu, goal: scenario.goal },
    beat: first,
    turns: baristaTurn(content, scenario.id, first, rng),
    order: [],
    misses: 0,
    status: CAFE_BEATS.length === 0 ? 'completed' : 'in-progress',
  };
};

const addToOrder = (
  order: readonly OrderLine[],
  menu: readonly MenuItem[],
  intent: ParsedIntent,
): readonly OrderLine[] =>
  intent.slots
    .filter((s) => s.slot === ITEM_SLOT && menu.some((m) => m.nounId === s.value && m.available))
    .reduce<readonly OrderLine[]>((acc, s) => {
      const qty = s.quantity ?? 1;
      return acc.some((l) => l.nounId === s.value)
        ? acc.map((l) => (l.nounId === s.value ? { ...l, quantity: l.quantity + qty } : l))
        : [...acc, { nounId: s.value, quantity: qty }];
    }, order);

export const step = (state: RoundState, input: string, deps: StepDeps): RoundState => {
  if (state.status === 'completed') return state;
  const say = (beat: string, r: RngState) =>
    baristaTurn(
      deps.content,
      state.round.scenarioId,
      beat,
      r,
      orderTotal(state.round, state.order),
    );
  if (isBranchBeat(state.beat)) return stepBranch(state, input, deps, say);
  const index = CAFE_BEATS.findIndex((b) => b.beat === state.beat);
  const current = CAFE_BEATS[index];
  if (!current) return state;

  const rng = rngAt(state.round.seed, state.turns.length);
  const parsed = deps.parse(input.trim(), {
    content: deps.content,
    expectedIntents: [current.intent, ...QUESTION_INTENTS],
  });
  const learner: Turn = { speaker: 'learner', text: input.trim(), parse: parsed };

  const question =
    parsed.kind === 'understood'
      ? parsed.intents.find((i) => QUESTION_INTENTS.includes(i.intent))
      : undefined;
  if (question) {
    const answer = answerQuestion(question, {
      menu: state.round.menu,
      scenarioId: state.round.scenarioId,
      content: deps.content,
      rng,
    });
    return { ...state, turns: [...state.turns, learner, ...answer] };
  }

  const matched =
    parsed.kind === 'understood'
      ? parsed.intents.find((i) => i.intent === current.intent)
      : undefined;
  const newOrder =
    matched && current.intent === ORDER_INTENT
      ? addToOrder(state.order, state.round.menu, matched)
      : state.order;
  const accepted =
    matched !== undefined && (current.intent !== ORDER_INTENT || newOrder !== state.order);

  if (!accepted) {
    const misses = state.misses + 1;
    return {
      ...state,
      turns: [
        ...state.turns,
        learner,
        ...escalate(misses, state.beat, deps.content, rng, state.round.scenarioId),
      ],
      misses,
    };
  }

  if (current.intent === ORDER_INTENT) {
    const detour = afterOrder(
      { ...state, order: newOrder, turns: [...state.turns, learner] },
      newOrder.filter((l) => !state.order.some((o) => o.nounId === l.nounId)).map((l) => l.nounId),
      deps.content,
      say,
      deps.twists,
    );
    if (detour) return detour;
  }

  const next = CAFE_BEATS[index + 1];
  const nextBeat = next?.beat ?? DONE_BEAT;
  return {
    ...state,
    beat: nextBeat,
    order: newOrder,
    misses: 0,
    status: next ? 'in-progress' : 'completed',
    turns: [
      ...state.turns,
      learner,
      ...baristaTurn(
        deps.content,
        state.round.scenarioId,
        next ? next.beat : CLOSING_BEAT,
        rng,
        orderTotal(state.round, newOrder),
      ),
    ],
  };
};

const METHOD_SLOT = 'method';
/** Pay intent accepted without a named method (e.g. "jag vill betala") still counts as paying. */
const UNNAMED_METHOD = 'unspecified';

const paymentMethod = (state: RoundState): string | undefined => {
  const paid = state.turns.flatMap((t) =>
    t.parse?.kind === 'understood' ? t.parse.intents.filter((i) => i.intent === 'pay') : [],
  );
  if (state.status !== 'completed' || paid.length === 0) return undefined;
  return paid.flatMap((i) => i.slots).find((s) => s.slot === METHOD_SLOT)?.value ?? UNNAMED_METHOD;
};

export const summarise = (
  state: RoundState,
  completedAt: string,
  categoryOf: CategoryOf = new Map(),
): RoundResult => {
  const errors: readonly GrammarError[] = state.turns.flatMap((t) =>
    t.parse?.kind === 'understood' ? t.parse.errors : [],
  );
  const goal = evaluateGoal(state.round, state.order, paymentMethod(state), categoryOf);
  const taskCompleted = state.status === 'completed' && state.order.length > 0 && goal.success;
  return {
    scenarioId: state.round.scenarioId,
    seed: state.round.seed,
    taskCompleted,
    errors,
    stars: taskCompleted ? 1 : 0,
    goalProblems: goal.problems,
    completedAt,
  };
};
