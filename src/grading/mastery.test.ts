import { describe, expect, it } from 'vitest';
import type { RoundResult, Stars } from '../engine/types';
import { MASTERY_DISTINCT_SEEDS, mastery } from './mastery';

const r = (scenarioId: string, seed: string, stars: Stars): RoundResult => ({
  scenarioId,
  seed,
  taskCompleted: stars > 0,
  errors: [],
  stars,
  completedAt: '2026-01-01T00:00:00.000Z',
});

describe('mastery', () => {
  it('requires the named number of distinct 3-star seeds', () => {
    expect(MASTERY_DISTINCT_SEEDS).toBe(3);
  });

  const cases: readonly [string, readonly RoundResult[], boolean, number][] = [
    ['no results', [], false, 0],
    ['two 3-star seeds', [r('a', 's1', 3), r('a', 's2', 3)], false, 2],
    ['three 3-star seeds', [r('a', 's1', 3), r('a', 's2', 3), r('a', 's3', 3)], true, 3],
    ['duplicate seeds count once', [r('a', 's1', 3), r('a', 's1', 3), r('a', 's2', 3)], false, 2],
    ['2-star rounds do not count', [r('a', 's1', 3), r('a', 's2', 2), r('a', 's3', 3)], false, 2],
    ['other scenarios ignored', [r('a', 's1', 3), r('a', 's2', 3), r('b', 's3', 3)], false, 2],
  ];
  it.each(cases)('%s', (_name, results, mastered, count) => {
    const m = mastery(results, 'a');
    expect(m.mastered).toBe(mastered);
    expect(m.threeStarSeeds).toBe(count);
  });

  it('reports best stars and rounds played for the scenario', () => {
    const m = mastery([r('a', 's1', 1), r('a', 's2', 2), r('b', 's3', 3)], 'a');
    expect(m.bestStars).toBe(2);
    expect(m.played).toBe(2);
    expect(mastery([], 'a').bestStars).toBe(0);
  });
});
