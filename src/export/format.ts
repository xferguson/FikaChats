/** Pure formatters for the parser-data export (paste into a GitHub issue). */
import type { FlaggedInput, MissedInput } from '../storage/types';

export const NO_FLAGS_TEXT = 'Inga flaggade inmatningar.';

export const formatFlagsJson = (
  flags: readonly FlaggedInput[],
  misses: readonly MissedInput[] = [],
): string => JSON.stringify({ flaggedInputs: flags, loggedMisses: misses }, null, 2);

const describe = (i: FlaggedInput | MissedInput): string =>
  `"${i.text}" (scenario ${i.scenarioId}, beat ${i.beat}, seed ${i.seed})`;

export const formatFlagsText = (
  flags: readonly FlaggedInput[],
  misses: readonly MissedInput[] = [],
): string => {
  if (flags.length === 0 && misses.length === 0) return NO_FLAGS_TEXT;
  const parts = [
    ...(flags.length > 0
      ? ['Flaggade (var giltig svenska):', ...flags.map((f) => `- ${describe(f)} ${f.flaggedAt}`)]
      : []),
    ...(misses.length > 0
      ? ['Loggade missar:', ...misses.map((m) => `- ${describe(m)} ${m.missedAt}`)]
      : []),
  ];
  return parts.join('\n');
};
