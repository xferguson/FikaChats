import type { Content } from '../content/validate';
import type { LexemeMatch } from '../engine/types';

/** Normalised surface form → every lexicon entry it can be. */
export type Lexicon = ReadonlyMap<string, readonly LexemeMatch[]>;

/** Build the lexicon from validated content: all four noun forms plus the closed-class words. */
export const buildLexicon = (content: Content): Lexicon => {
  const map = new Map<string, LexemeMatch[]>();
  const add = (form: string, match: LexemeMatch): void => {
    const key = form.toLowerCase();
    map.set(key, [...(map.get(key) ?? []), match]);
  };

  for (const noun of content.nouns) {
    const base = { entryId: noun.id, lemma: noun.lemma, pos: 'noun', gender: noun.gender } as const;
    add(noun.forms.indefSg, { ...base, definiteness: 'indefinite', number: 'singular' });
    add(noun.forms.defSg, { ...base, definiteness: 'definite', number: 'singular' });
    if (noun.forms.indefPl !== null)
      add(noun.forms.indefPl, { ...base, definiteness: 'indefinite', number: 'plural' });
    if (noun.forms.defPl !== null)
      add(noun.forms.defPl, { ...base, definiteness: 'definite', number: 'plural' });
  }

  for (const w of content.words) {
    add(w.form, {
      entryId: w.id,
      lemma: w.lemma ?? w.form,
      pos: w.pos === 'article' || w.pos === 'numeral' ? w.pos : 'other',
      ...(w.gender === undefined ? {} : { gender: w.gender }),
      ...(w.definiteness === undefined ? {} : { definiteness: w.definiteness }),
      ...(w.number === undefined ? {} : { number: w.number }),
    });
  }

  return map;
};
