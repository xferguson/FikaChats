/**
 * Shared domain contracts. Parallel tasks build against these types.
 * Changing an existing type here is a planning-level change: keep it additive where possible.
 *
 * Everything is immutable data. Behaviour lives in pure functions in the owning module:
 *   - src/engine/rng.ts        seeded RNG               (T1.1)
 *   - src/engine/round.ts      dialogue state machine   (T1.1)
 *   - src/parser/parse.ts      input -> ParseResult     (T1.2)
 *   - src/grading/*.ts         agreement + stars        (T2.1, T2.2)
 *   - src/storage/*.ts         persistence adapter      (T1.6)
 */
import type { GrammarErrorType, ItemCategory } from '../content/schema';

export type { GrammarErrorType, ItemCategory };

/* ---------- Randomness (pure, state-passing) ---------- */

export interface RngState {
  /** Human-shareable seed shown on the results screen, e.g. "K7Q2". */
  readonly seed: string;
  /** Internal generator state. */
  readonly state: number;
}

/** Returns a float in [0, 1) and the next state. Never mutates. */
export type NextFloat = (rng: RngState) => readonly [value: number, next: RngState];

/* ---------- Language ---------- */

export type Gender = 'common' | 'neuter';
export type Definiteness = 'indefinite' | 'definite';
export type GrammaticalNumber = 'singular' | 'plural';

export interface Token {
  /** As typed (trimmed). */
  readonly raw: string;
  /** Normalised for matching (lower-case, punctuation stripped). */
  readonly norm: string;
}

/** A lexicon hit for one token: which entry and which form was used. */
export interface LexemeMatch {
  readonly entryId: string;
  readonly lemma: string;
  readonly pos: 'noun' | 'adjective' | 'numeral' | 'article' | 'other';
  readonly gender?: Gender;
  readonly definiteness?: Definiteness;
  readonly number?: GrammaticalNumber;
}

/** Reported by word and type only, never by position (indirect corrective feedback). */
export interface GrammarError {
  readonly type: GrammarErrorType;
  /** Lemma shown to the learner, e.g. "bulle" in "gender: bulle". */
  readonly word: string;
}

export type IntentId = string;

export interface SlotValue {
  readonly slot: string;
  /** Lexicon entry id (e.g. "kanelbulle") or literal value (e.g. "2", "kort"). */
  readonly value: string;
  readonly quantity?: number;
}

export interface ParsedIntent {
  readonly intent: IntentId;
  readonly slots: readonly SlotValue[];
}

export type ParseResult =
  | {
      readonly kind: 'understood';
      readonly intents: readonly ParsedIntent[];
      readonly errors: readonly GrammarError[];
      readonly tokens: readonly Token[];
    }
  | {
      readonly kind: 'not-understood';
      readonly tokens: readonly Token[];
      /** Developer-facing reason, logged for parser coverage work. */
      readonly reason: string;
    };

/* ---------- Rounds ---------- */

export interface MenuItem {
  /** Noun entry id from content/nouns. */
  readonly nounId: string;
  /** Price in whole kronor. */
  readonly price: number;
  readonly available: boolean;
}

/** Machine-checkable goal requirement: at least `quantity` items of `category`. */
export interface GoalRequirement {
  readonly category: ItemCategory;
  readonly quantity: number;
}

export interface Goal {
  /** Short English task brief, e.g. "You have 80 kr. Get a hot drink and something sweet." */
  readonly briefEn: string;
  readonly budget?: number;
  /** Present on generated goals (T3.1). */
  readonly requirements?: readonly GoalRequirement[];
}

export interface ScenarioBeat {
  readonly beat: string;
  /** Intent the learner must express to leave this beat. */
  readonly intent: string;
  /** Content beat holding the barista line that opens this beat (defaults to `beat`). */
  readonly line?: string;
}

/** A playable scenario: declared as data, including its dialogue beats. */
export interface Scenario {
  readonly id: string;
  readonly menu: readonly MenuItem[];
  readonly goal: Goal;
  /** Ordered dialogue flow. After the last beat the round completes. */
  readonly beats: readonly ScenarioBeat[];
}

export interface Round {
  readonly scenarioId: string;
  readonly seed: string;
  readonly menu: readonly MenuItem[];
  readonly goal: Goal;
  /** The scenario's beats, carried so stepping needs no scenario lookup. */
  readonly beats: readonly ScenarioBeat[];
}

export type Speaker = 'barista' | 'learner';

export interface Turn {
  readonly speaker: Speaker;
  readonly text: string;
  readonly glossEn?: string;
  /** Language of `text` when it is not Swedish (e.g. an English nudge). */
  readonly lang?: 'en';
  /** Present on learner turns. */
  readonly parse?: ParseResult;
}

export interface OrderLine {
  readonly nounId: string;
  readonly quantity: number;
}

export type RoundStatus = 'in-progress' | 'completed';

export interface RoundState {
  readonly round: Round;
  /** Current dialogue beat, e.g. "greet" | "order" | "clarify" | "pay" | "done". */
  readonly beat: string;
  readonly turns: readonly Turn[];
  readonly order: readonly OrderLine[];
  /** Consecutive misunderstood inputs in the current beat (drives escalating hints). */
  readonly misses: number;
  readonly status: RoundStatus;
}

export type Stars = 0 | 1 | 2 | 3;

/** Why a round's goal was not met (layer 1). */
export type GoalProblem = 'no-payment' | 'over-budget' | 'missing-category';

export interface RoundResult {
  readonly scenarioId: string;
  readonly seed: string;
  readonly taskCompleted: boolean;
  readonly errors: readonly GrammarError[];
  readonly stars: Stars;
  /** Why the goal was not met; empty when it was. Absent on results saved before T6.2. */
  readonly goalProblems?: readonly GoalProblem[] | undefined;
  /** ISO timestamp, supplied by the shell (the core never reads the clock). */
  readonly completedAt: string;
}
