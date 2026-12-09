/**
 * ProgressStore over an injected Storage. The only module that touches localStorage.
 * Data is stored as `{ version, data }`, migrated then Zod-validated on read. Corrupt values are
 * copied to a `…:corrupt` backup key and treated as empty. Writes never throw: they return a Result.
 */
import type { RoundResult } from '../engine/types';
import { STORAGE_PREFIX } from './clearAppData';
import {
  CURRENT_VERSION,
  EnvelopeSchema,
  FlagsSchema,
  MissesSchema,
  ResultsSchema,
  SettingsSchema,
} from './schemas';
import type { FlaggedInput, MissedInput, ProgressStore } from './types';

export type StoreResult =
  | { readonly ok: true }
  | { readonly ok: false; readonly reason: 'quota' | 'unavailable'; readonly message: string };

/** ProgressStore whose writes report failure instead of throwing (assignable to the contract). */
export interface SafeProgressStore extends ProgressStore {
  readonly saveResult: (result: RoundResult) => StoreResult;
  readonly saveFlag: (flag: FlaggedInput) => StoreResult;
  readonly loadMisses: () => readonly MissedInput[];
  readonly saveMiss: (miss: MissedInput) => StoreResult;
  readonly loadShowPlayButtons: () => boolean;
  readonly saveShowPlayButtons: (show: boolean) => StoreResult;
}

/** Migration from version N to N+1, keyed by N. Pure. */
export type Migrations = Readonly<Record<number, (data: unknown) => unknown>>;

export type MigrateResult = { readonly ok: true; readonly data: unknown } | { readonly ok: false };

export const migrate = (
  data: unknown,
  from: number,
  to: number,
  migrations: Migrations,
): MigrateResult => {
  if (from > to) return { ok: false };
  let current = data;
  for (let v = from; v < to; v += 1) {
    const step = migrations[v];
    if (!step) return { ok: false };
    current = step(current);
  }
  return { ok: true, data: current };
};

/** Registered migrations (none yet: v1 is the first version). */
const MIGRATIONS: Migrations = {};

const RESULTS_KEY = `${STORAGE_PREFIX}results`;
const FLAGS_KEY = `${STORAGE_PREFIX}flags`;
const MISSES_KEY = `${STORAGE_PREFIX}misses`;
const SETTINGS_KEY = `${STORAGE_PREFIX}settings`;

interface Schema<T> {
  readonly safeParse: (
    v: unknown,
  ) => { readonly success: true; readonly data: T } | { readonly success: false };
}

const readList = <T>(storage: Storage, key: string, schema: Schema<readonly T[]>): readonly T[] => {
  let raw: string | null;
  try {
    raw = storage.getItem(key);
  } catch {
    return [];
  }
  if (raw === null) return [];
  const quarantine = (): readonly T[] => {
    try {
      storage.setItem(`${key}:corrupt`, raw);
    } catch {
      /* backup is best effort */
    }
    return [];
  };
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    return quarantine();
  }
  const envelope = EnvelopeSchema.safeParse(json);
  if (!envelope.success) return quarantine();
  const migrated = migrate(envelope.data.data, envelope.data.version, CURRENT_VERSION, MIGRATIONS);
  if (!migrated.ok) return quarantine();
  const parsed = schema.safeParse(migrated.data);
  return parsed.success ? parsed.data : quarantine();
};

const append = <T>(
  storage: Storage,
  key: string,
  schema: Schema<readonly T[]>,
  item: T,
): StoreResult => {
  const next = [...readList(storage, key, schema), item];
  try {
    storage.setItem(key, JSON.stringify({ version: CURRENT_VERSION, data: next }));
    return { ok: true };
  } catch (e) {
    const quota = e instanceof Error && e.name === 'QuotaExceededError';
    return {
      ok: false,
      reason: quota ? 'quota' : 'unavailable',
      message: e instanceof Error ? e.message : 'storage write failed',
    };
  }
};

const readShowPlayButtons = (storage: Storage): boolean => {
  try {
    const raw = storage.getItem(SETTINGS_KEY);
    if (raw === null) return true;
    const envelope = EnvelopeSchema.safeParse(JSON.parse(raw));
    if (!envelope.success) return true;
    const parsed = SettingsSchema.safeParse(envelope.data.data);
    return parsed.success ? (parsed.data.showPlayButtons ?? true) : true;
  } catch {
    return true;
  }
};

export const createProgressStore = (storage: Storage): SafeProgressStore => ({
  loadResults: () => readList<RoundResult>(storage, RESULTS_KEY, ResultsSchema),
  saveResult: (result) => append<RoundResult>(storage, RESULTS_KEY, ResultsSchema, result),
  loadFlags: () => readList<FlaggedInput>(storage, FLAGS_KEY, FlagsSchema),
  saveFlag: (flag) => append<FlaggedInput>(storage, FLAGS_KEY, FlagsSchema, flag),
  clearFlags: () => {
    try {
      storage.removeItem(FLAGS_KEY);
    } catch {
      /* best effort */
    }
  },
  clearMisses: () => {
    try {
      storage.removeItem(MISSES_KEY);
    } catch {
      /* best effort */
    }
  },
  loadMisses: () => readList<MissedInput>(storage, MISSES_KEY, MissesSchema),
  saveMiss: (miss) => append<MissedInput>(storage, MISSES_KEY, MissesSchema, miss),
  loadShowPlayButtons: () => readShowPlayButtons(storage),
  saveShowPlayButtons: (show) => {
    try {
      storage.setItem(
        SETTINGS_KEY,
        JSON.stringify({ version: CURRENT_VERSION, data: { showPlayButtons: show } }),
      );
      return { ok: true };
    } catch (e) {
      return {
        ok: false,
        reason: 'unavailable',
        message: e instanceof Error ? e.message : 'storage write failed',
      };
    }
  },
});
