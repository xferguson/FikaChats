/** Pure formatters for the parser-data export (paste into a GitHub issue). */
import type { FlaggedInput } from '../storage/types';

export const NO_FLAGS_TEXT = 'Inga flaggade inmatningar.';

export const formatFlagsJson = (flags: readonly FlaggedInput[]): string =>
  JSON.stringify({ flaggedInputs: flags }, null, 2);

export const formatFlagsText = (flags: readonly FlaggedInput[]): string =>
  flags.length === 0
    ? NO_FLAGS_TEXT
    : flags
        .map(
          (f) =>
            `"${f.text}" (scenario ${f.scenarioId}, beat ${f.beat}, seed ${f.seed}, ${f.flaggedAt})`,
        )
        .join('\n');
