/**
 * Parser contract (implementation: T1.2 in src/parser/parse.ts).
 * The parser is pure and total: it never throws on learner input.
 */
import type { Content } from '../content/validate';
import type { IntentId, ParseResult } from '../engine/types';

export interface ParseContext {
  /** Validated, verified content only (uncertain entries already excluded). */
  readonly content: Content;
  /** Intents acceptable at the current beat; others are treated as not understood. */
  readonly expectedIntents: readonly IntentId[];
}

export type Parse = (input: string, ctx: ParseContext) => ParseResult;
