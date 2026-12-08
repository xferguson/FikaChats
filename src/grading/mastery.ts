/** Mastery rules (T5.2): pure. A scenario is mastered after enough 3-star rounds on distinct seeds. */
import type { RoundResult, Stars } from '../engine/types';

/** Number of distinct seeds that must each have a 3-star round to master a scenario. */
export const MASTERY_DISTINCT_SEEDS = 3;

export interface Mastery {
  readonly mastered: boolean;
  /** Distinct seeds with a 3-star round (uncapped). */
  readonly threeStarSeeds: number;
  readonly bestStars: Stars;
  readonly played: number;
}

export const mastery = (results: readonly RoundResult[], scenarioId: string): Mastery => {
  const mine = results.filter((r) => r.scenarioId === scenarioId);
  const threeStarSeeds = new Set(mine.filter((r) => r.stars === 3).map((r) => r.seed)).size;
  const bestStars = mine.reduce<Stars>((best, r) => (r.stars > best ? r.stars : best), 0);
  return {
    mastered: threeStarSeeds >= MASTERY_DISTINCT_SEEDS,
    threeStarSeeds,
    bestStars,
    played: mine.length,
  };
};
