/** Zod schemas for everything read back from localStorage. */
import { z } from 'zod';
import { GrammarErrorType } from '../content/schema';

export const CURRENT_VERSION = 1;

const GrammarErrorSchema = z.strictObject({ type: GrammarErrorType, word: z.string() });

export const RoundResultSchema = z.strictObject({
  scenarioId: z.string(),
  seed: z.string(),
  taskCompleted: z.boolean(),
  errors: z.array(GrammarErrorSchema),
  stars: z.union([z.literal(0), z.literal(1), z.literal(2), z.literal(3)]),
  goalProblems: z.array(z.enum(['no-payment', 'over-budget', 'missing-category'])).optional(),
  completedAt: z.string(),
});

export const FlaggedInputSchema = z.strictObject({
  text: z.string(),
  scenarioId: z.string(),
  beat: z.string(),
  seed: z.string(),
  flaggedAt: z.string(),
});

export const MissedInputSchema = z.strictObject({
  text: z.string(),
  scenarioId: z.string(),
  beat: z.string(),
  seed: z.string(),
  missedAt: z.string(),
});

/** Envelope: `{ version, data }`. Data is validated separately, after migration. */
export const EnvelopeSchema = z.object({ version: z.number().int().min(0), data: z.unknown() });

export const ResultsSchema = z.array(RoundResultSchema);
export const FlagsSchema = z.array(FlaggedInputSchema);
export const MissesSchema = z.array(MissedInputSchema);

export const SettingsSchema = z.object({ showPlayButtons: z.boolean().optional() });
