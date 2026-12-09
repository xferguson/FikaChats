/**
 * Agreement checker (T2.1): pure, total, deterministic. Finds gender, definiteness and number
 * errors in a noun phrase (article or numeral directly before a noun). Errors carry only a type
 * and a word, never a position (indirect corrective feedback).
 *
 * Gender errors name the article; definiteness and number errors name the noun as typed.
 */
import type { AdjectiveEntry } from '../content/schema';
import type { Content } from '../content/validate';
import type { GrammarError, LexemeMatch, Token } from '../engine/types';
import { buildLexicon, type Lexicon } from '../parser/lexicon';

/** The determiner before a noun: an article, or a quantity (numeral or digits). */
type Determiner =
  | { readonly kind: 'article'; readonly norm: string; readonly gender: string | undefined }
  | { readonly kind: 'quantity'; readonly value: number };

const numeralValue = (match: LexemeMatch, content: Content): number | undefined =>
  match.pos === 'numeral' ? content.words.find((w) => w.id === match.entryId)?.value : undefined;

const determinerOf = (token: Token, lexicon: Lexicon, content: Content): Determiner | undefined => {
  if (/^\d+$/u.test(token.norm)) return { kind: 'quantity', value: Number(token.norm) };
  const matches = lexicon.get(token.norm) ?? [];
  const article = matches.find((m) => m.pos === 'article');
  if (article !== undefined) return { kind: 'article', norm: token.norm, gender: article.gender };
  for (const m of matches) {
    const value = numeralValue(m, content);
    if (value !== undefined) return { kind: 'quantity', value };
  }
  return undefined;
};

type AdjectiveForm = keyof AdjectiveEntry['forms'];

/** A typed word that is a form of an adjective, with which form it is. */
interface AdjectiveToken {
  readonly norm: string;
  readonly forms: ReadonlySet<AdjectiveForm>;
}

const adjectiveForms = (content: Content): ReadonlyMap<string, ReadonlySet<AdjectiveForm>> => {
  const map = new Map<string, Set<AdjectiveForm>>();
  for (const adj of content.adjectives) {
    for (const kind of ['common', 'neuter', 'pluralOrDefinite'] as const) {
      const key = adj.forms[kind].toLowerCase();
      map.set(key, (map.get(key) ?? new Set<AdjectiveForm>()).add(kind));
    }
  }
  return map;
};

/**
 * Adjective forms acceptable before this noun entry, or undefined when the context does not
 * constrain them (definite nouns, bare singulars of unknown number).
 */
const expectedAdjectiveForms = (
  det: Determiner | undefined,
  candidate: readonly LexemeMatch[],
  entry: { readonly gender: string; readonly servingGender?: string | undefined } | undefined,
): ReadonlySet<AdjectiveForm> | undefined => {
  const singularForms = (genders: readonly (string | undefined)[]): Set<AdjectiveForm> =>
    new Set(genders.map((g) => (g === 'neuter' ? 'neuter' : 'common')));
  const noun = [entry?.gender, entry?.servingGender];
  const indefiniteSingular = candidate.some(
    (m) => m.number === 'singular' && m.definiteness === 'indefinite',
  );
  const indefinitePlural = candidate.some(
    (m) => m.number === 'plural' && m.definiteness === 'indefinite',
  );
  if (det?.kind === 'article') {
    const genders = noun.includes(det.gender) ? [det.gender] : noun;
    return singularForms(genders);
  }
  if (det?.kind === 'quantity') {
    if (det.value >= 2)
      return indefinitePlural || !indefiniteSingular ? new Set(['pluralOrDefinite']) : undefined;
    return indefiniteSingular ? singularForms(noun) : undefined;
  }
  if (indefinitePlural && !indefiniteSingular) return new Set(['pluralOrDefinite']);
  if (indefiniteSingular && !indefinitePlural) return singularForms(noun);
  return undefined;
};

/** Errors for one noun entry read from the forms `candidate` that the typed word could be. */
const errorsFor = (
  det: Determiner | undefined,
  form: string,
  candidate: readonly LexemeMatch[],
  content: Content,
  adjectives: readonly AdjectiveToken[],
): readonly GrammarError[] => {
  const entry = content.nouns.find((n) => n.id === candidate[0]?.entryId);
  const out: GrammarError[] = [];
  const expected = expectedAdjectiveForms(det, candidate, entry);
  if (expected !== undefined) {
    for (const adj of adjectives) {
      if (![...adj.forms].some((f) => expected.has(f)))
        out.push({ type: 'agreement', word: adj.norm });
    }
  }
  const indefinitePlural = candidate.some(
    (m) => m.number === 'plural' && m.definiteness === 'indefinite',
  );
  const definite = candidate.some((m) => m.definiteness === 'definite');

  if (det === undefined) return out;
  if (det.kind === 'article') {
    if (
      det.gender !== undefined &&
      det.gender !== entry?.gender &&
      det.gender !== entry?.servingGender
    ) {
      out.push({ type: 'gender', word: det.norm });
    }
    const indefiniteSingular = candidate.some(
      (m) => m.number === 'singular' && m.definiteness === 'indefinite',
    );
    if (!indefiniteSingular) out.push({ type: definite ? 'definiteness' : 'number', word: form });
  } else if (det.value >= 2 && !indefinitePlural) {
    if (definite) out.push({ type: 'definiteness', word: form });
    else if (entry?.forms.indefPl != null) out.push({ type: 'number', word: form });
  }
  return out;
};

/**
 * Check agreement between each noun and the article or numeral immediately before it.
 * Ambiguous forms (e.g. a noun whose singular and plural match) are read in the learner's favour.
 */
export const checkAgreement = (
  tokens: readonly Token[],
  content: Content,
): readonly GrammarError[] => {
  const lexicon = buildLexicon(content);
  const adjForms = adjectiveForms(content);
  const found: GrammarError[] = [];

  tokens.forEach((token, i) => {
    const nounMatches = (lexicon.get(token.norm) ?? []).filter((m) => m.pos === 'noun');
    if (nounMatches.length === 0) return;
    // Adjectives sit between the determiner and the noun.
    const adjectives: AdjectiveToken[] = [];
    let start = i;
    for (let k = i - 1; k >= 0; k--) {
      const forms = adjForms.get(tokens[k]?.norm ?? '');
      if (forms === undefined) break;
      adjectives.unshift({ norm: tokens[k]?.norm ?? '', forms });
      start = k;
    }
    const previous = tokens[start - 1];
    const det = previous === undefined ? undefined : determinerOf(previous, lexicon, content);
    if (det === undefined && adjectives.length === 0) return;

    // If the form belongs to several entries, keep the reading with the fewest errors.
    const entryIds = [...new Set(nounMatches.map((m) => m.entryId))];
    const best = entryIds
      .map((id) =>
        errorsFor(
          det,
          token.norm,
          nounMatches.filter((m) => m.entryId === id),
          content,
          adjectives,
        ),
      )
      .reduce((a, b) => (b.length < a.length ? b : a));
    found.push(...best);
  });

  const seen = new Set<string>();
  return found.filter((e) => {
    const key = `${e.type}:${e.word}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};
