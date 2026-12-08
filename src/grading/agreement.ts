import type { Content } from '../content/validate';
import type { GrammarError, Token } from '../engine/types';

/** Stub (red phase): finds no errors. */
export const checkAgreement = (
  _tokens: readonly Token[],
  _content: Content,
): readonly GrammarError[] => [];
