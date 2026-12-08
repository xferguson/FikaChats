/**
 * Escalating response to misunderstood input. Pure: lines come from content, choice from the
 * seeded RNG.
 *   level 1: "Förlåt?"            (beat `not-understood`)
 *   level 2: beat-specific rephrase (beat `rephrase-<beat>`)
 *   level 3+: English nudge          (beat `nudge-<beat>`), shown from its `glossEn`
 * A level with no line for the beat falls back to the previous level.
 */
import type { Content } from '../content/validate';
import { pick } from './rng';
import type { RngState, Turn } from './types';

const GENERIC_BEAT = 'not-understood';
const REPHRASE_PREFIX = 'rephrase-';
const NUDGE_PREFIX = 'nudge-';
const MAX_LEVEL = 3;

type Level = (beat: string) => string;
/** Beat name holding the lines for each escalation level (index 0 = level 1). */
const LEVELS: readonly Level[] = [
  () => GENERIC_BEAT,
  (beat) => `${REPHRASE_PREFIX}${beat}`,
  (beat) => `${NUDGE_PREFIX}${beat}`,
];

export const escalate = (
  misses: number,
  beat: string,
  content: Content,
  rng: RngState,
  scenarioId = 'cafe',
): readonly Turn[] => {
  const top = Math.min(Math.trunc(misses), MAX_LEVEL);
  for (let level = top; level >= 1; level -= 1) {
    const lineBeat = LEVELS[level - 1]?.(beat);
    const candidates = content.lines.filter(
      (l) => l.scenario === scenarioId && l.beat === lineBeat,
    );
    const [chosen] = pick(rng, candidates);
    if (!chosen) continue;
    return level === MAX_LEVEL
      ? [{ speaker: 'barista', text: chosen.glossEn, lang: 'en' }]
      : [{ speaker: 'barista', text: chosen.sv, glossEn: chosen.glossEn }];
  }
  return [];
};
