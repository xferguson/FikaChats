/**
 * Persistence contract (implementation: T1.6). The only module allowed to touch localStorage.
 * All keys are prefixed with STORAGE_PREFIX (see clearAppData.ts). Stored data is versioned and
 * validated on read; corrupt data is discarded, never crashes the app.
 */
import type { RoundResult } from '../engine/types';

export interface FlaggedInput {
  readonly text: string;
  readonly scenarioId: string;
  readonly beat: string;
  readonly seed: string;
  readonly flaggedAt: string;
}

export interface ProgressStore {
  readonly loadResults: () => readonly RoundResult[];
  readonly saveResult: (result: RoundResult) => void;
  readonly loadFlags: () => readonly FlaggedInput[];
  readonly saveFlag: (flag: FlaggedInput) => void;
  /** Remove all flagged inputs (debug export "Clear"). */
  readonly clearFlags?: () => void;
}
