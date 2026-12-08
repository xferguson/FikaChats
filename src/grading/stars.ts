/** Star rules (T2.2): pure. 0 = not completed, 1 = completed, 2 = few errors, 3 = no errors. */
import type { GrammarError, Stars } from '../engine/types';

/** Completed rounds with at most this many errors earn 2 stars. */
export const MAX_ERRORS_FOR_TWO_STARS = 2;

export const starsFor = (taskCompleted: boolean, errors: readonly GrammarError[]): Stars => {
  if (!taskCompleted) return 0;
  if (errors.length === 0) return 3;
  return errors.length <= MAX_ERRORS_FOR_TWO_STARS ? 2 : 1;
};
