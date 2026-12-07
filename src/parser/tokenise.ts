import type { Token } from '../engine/types';
import { normalise } from './normalise';

/** Split on whitespace, keeping the raw text; tokens that normalise to nothing are dropped. */
export const tokenise = (input: string): readonly Token[] =>
  input
    .split(/\s+/)
    .map((raw) => ({ raw, norm: normalise(raw) }))
    .filter((token) => token.norm !== '');
