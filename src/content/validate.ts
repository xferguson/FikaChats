import type { z } from 'zod';
import {
  AdjectiveEntry,
  BaristaLine,
  CorpusFile,
  IntentPattern,
  ModelAnswer,
  NounEntry,
  WordEntry,
} from './schema';

/** Content directory → schema. Add a directory by adding a line here (and a schema). */
const registry = {
  nouns: NounEntry,
  adjectives: AdjectiveEntry,
  lines: BaristaLine,
  patterns: IntentPattern,
  corpus: CorpusFile,
  words: WordEntry,
  models: ModelAnswer,
} as const;

type Registry = typeof registry;
export type ContentKind = keyof Registry;

export type Content = { readonly [K in ContentKind]: readonly z.infer<Registry[K]>[] };

export interface ContentError {
  readonly path: string;
  readonly message: string;
}

export interface ValidationResult {
  readonly content: Content;
  readonly errors: readonly ContentError[];
  /** Paths of entries marked `confidence: "uncertain"`: excluded from `content`, listed for review. */
  readonly uncertain: readonly string[];
}

const isKind = (dir: string | undefined): dir is ContentKind =>
  dir !== undefined && Object.hasOwn(registry, dir);

const emptyContent = (): { [K in ContentKind]: z.infer<Registry[K]>[] } => ({
  nouns: [],
  adjectives: [],
  lines: [],
  patterns: [],
  corpus: [],
  words: [],
  models: [],
});

const fileStem = (path: string): string =>
  path
    .split('/')
    .pop()
    ?.replace(/\.json$/, '') ?? '';

/**
 * Pure: validate a map of `content/<kind>/.../<id>.json` paths to parsed JSON.
 * Never throws; every problem is returned as a ContentError.
 */
export const validateContentFiles = (
  files: Readonly<Record<string, unknown>>,
): ValidationResult => {
  const content = emptyContent();
  const errors: ContentError[] = [];
  const uncertain: string[] = [];

  for (const [path, raw] of Object.entries(files).sort(([a], [b]) => a.localeCompare(b))) {
    const kind = path.split('/')[1];
    if (!isKind(kind)) {
      errors.push({ path, message: `unknown content directory "${kind ?? ''}"` });
      continue;
    }
    const parsed = registry[kind].safeParse(raw);
    if (!parsed.success) {
      const detail = parsed.error.issues
        .map((issue) => `${issue.path.join('.') || '(root)'}: ${issue.message}`)
        .join('; ');
      errors.push({ path, message: detail });
      continue;
    }
    const entry = parsed.data;
    if (entry.id !== fileStem(path)) {
      errors.push({ path, message: `file name must match id "${entry.id}"` });
      continue;
    }
    if ('confidence' in entry && entry.confidence === 'uncertain') {
      uncertain.push(path);
      continue;
    }
    (content[kind] as unknown[]).push(entry);
  }

  return { content, errors, uncertain };
};
