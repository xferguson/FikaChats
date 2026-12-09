/**
 * Content schemas: the single source of truth for the shape of every file under /content.
 * One entry per file; the file name (without .json) must equal the entry `id`.
 */
import { z } from 'zod';

export const Confidence = z.enum(['verified', 'uncertain']);

/** Shared provenance fields. `source` cites SAOL/svenska.se (or explains the check made). */
const provenance = {
  source: z.string().min(1, 'source is required (cite SAOL/svenska.se or describe the check)'),
  confidence: Confidence,
  notes: z.string().optional(),
};

const id = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'id must be kebab-case ascii');
const word = z.string().min(1);

export const Gender = z.enum(['common', 'neuter']); // en-ord / ett-ord

/** What a menu item is, used by the goal generator (drinks and pastries). */
export const ItemCategory = z.enum(['hot-drink', 'cold-drink', 'sweet', 'savoury']);

export const NounEntry = z.strictObject({
  id,
  lemma: word,
  gender: Gender,
  /** null where a form does not exist or is not used (e.g. mass nouns in plural). */
  forms: z.strictObject({
    indefSg: word,
    defSg: word,
    indefPl: word.nullable(),
    defPl: word.nullable(),
  }),
  /**
   * Gender used when ordering a serving, where it differs from the lexical gender,
   * e.g. kaffe is inflected "kaffet" but a cup is ordered as "en kaffe".
   */
  servingGender: Gender.optional(),
  /** Menu category; only categorised nouns can appear on a generated menu. */
  category: ItemCategory.optional(),
  glossEn: word,
  ...provenance,
});

export const AdjectiveEntry = z.strictObject({
  id,
  lemma: word,
  forms: z.strictObject({
    common: word,
    neuter: word,
    /** Plural and definite (weak) form, e.g. "stora". */
    pluralOrDefinite: word,
  }),
  glossEn: word,
  ...provenance,
});

export const BaristaLine = z.strictObject({
  id,
  scenario: id,
  /** Dialogue beat this line belongs to, e.g. greet, order, clarify, out-of-stock, pay, bye. */
  beat: id,
  sv: word,
  glossEn: word,
  ...provenance,
});

/** Closed-class words: articles, numerals, pronouns, politeness and filler words, common verbs. */
export const WordEntry = z.strictObject({
  id,
  form: word,
  pos: z.enum([
    'article',
    'numeral',
    'pronoun',
    'politeness',
    'filler',
    'verb',
    'preposition',
    'conjunction',
    'adverb',
    'interjection',
    'noun',
  ]),
  /** Word list this word belongs to (e.g. "method" for payment methods), used by `{slot=@group}`. */
  group: id.optional(),
  /** Lemma when `form` is an inflected form (e.g. form "vill", lemma "vilja"). */
  lemma: word.optional(),
  gender: Gender.optional(),
  number: z.enum(['singular', 'plural']).optional(),
  definiteness: z.enum(['indefinite', 'definite']).optional(),
  /** Numeric value for numerals. */
  value: z.number().int().nonnegative().optional(),
  glossEn: word,
  ...provenance,
});

/** Native-style model answers, unlocked after a round (layer 3: "was it natural?"). */
export const ModelAnswer = z.strictObject({
  id,
  scenario: id,
  beat: id,
  sv: z.array(word).min(1).max(3),
  glossEn: word,
  ...provenance,
});

/** Parser intent pattern; the pattern mini-language is defined by the parser (src/parser). */
export const IntentPattern = z.strictObject({
  id,
  intent: id,
  patterns: z.array(word).min(1),
});

export const GrammarErrorType = z.enum([
  'gender',
  'definiteness',
  'number',
  'agreement',
  'inflection',
  'word-order',
]);

const CorpusError = z.strictObject({ type: GrammarErrorType, word });

/** Parser coverage corpus: the riskiest-assumption measurement. */
export const CorpusFile = z.strictObject({
  id,
  intent: id,
  /** Correct Swedish the parser must understand. */
  accept: z.array(z.strictObject({ text: word, note: z.string().optional() })),
  /** Off-topic or nonsense input that must yield "Förlåt?". */
  reject: z.array(z.strictObject({ text: word, note: z.string().optional() })),
  /** Understood but grammatically wrong: the parser must report exactly these errors. */
  errors: z.array(z.strictObject({ text: word, expect: z.array(CorpusError).min(1) })).default([]),
});

export type ItemCategory = z.infer<typeof ItemCategory>;
export type NounEntry = z.infer<typeof NounEntry>;
export type AdjectiveEntry = z.infer<typeof AdjectiveEntry>;
export type BaristaLine = z.infer<typeof BaristaLine>;
export type IntentPattern = z.infer<typeof IntentPattern>;
export type WordEntry = z.infer<typeof WordEntry>;
export type ModelAnswer = z.infer<typeof ModelAnswer>;
export type CorpusFile = z.infer<typeof CorpusFile>;
export type GrammarErrorType = z.infer<typeof GrammarErrorType>;
