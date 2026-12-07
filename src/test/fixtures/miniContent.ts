/**
 * Tiny, high-confidence content set for unit tests of the parser, engine and grading.
 * Built through the real validator so it can never drift from the schema.
 * Production content lives in /content; extend this fixture only with words you are certain of.
 */
import { type Content, validateContentFiles } from '../../content/validate';

const saol = (word: string) => `https://svenska.se/saol/?sok=${encodeURIComponent(word)}`;

const noun = (
  id: string,
  gender: 'common' | 'neuter',
  forms: [string, string, string, string],
  glossEn: string,
) => ({
  [`content/nouns/${id}.json`]: {
    id,
    lemma: forms[0],
    gender,
    forms: { indefSg: forms[0], defSg: forms[1], indefPl: forms[2], defPl: forms[3] },
    glossEn,
    source: saol(forms[0]),
    confidence: 'verified',
  },
});

const word = (id: string, form: string, pos: string, glossEn: string, extra: object = {}) => ({
  [`content/words/${id}.json`]: {
    id,
    form,
    pos,
    glossEn,
    source: saol(form),
    confidence: 'verified',
    ...extra,
  },
});

const files = {
  ...noun(
    'kanelbulle',
    'common',
    ['kanelbulle', 'kanelbullen', 'kanelbullar', 'kanelbullarna'],
    'cinnamon bun',
  ),
  ...noun('kaka', 'common', ['kaka', 'kakan', 'kakor', 'kakorna'], 'cookie, cake'),
  ...noun('smorgas', 'common', ['smörgås', 'smörgåsen', 'smörgåsar', 'smörgåsarna'], 'sandwich'),
  ...noun(
    'croissant',
    'common',
    ['croissant', 'croissanten', 'croissanter', 'croissanterna'],
    'croissant',
  ),
  ...noun('apple', 'neuter', ['äpple', 'äpplet', 'äpplen', 'äpplena'], 'apple'),
  ...word('en', 'en', 'article', 'a/an (common gender)', { gender: 'common', number: 'singular' }),
  ...word('ett', 'ett', 'article', 'a/an (neuter)', { gender: 'neuter', number: 'singular' }),
  ...word('tva', 'två', 'numeral', 'two', { value: 2 }),
  ...word('tre', 'tre', 'numeral', 'three', { value: 3 }),
  ...word('hej', 'hej', 'interjection', 'hi'),
  ...word('tack', 'tack', 'politeness', 'thanks, please'),
  ...word('jag', 'jag', 'pronoun', 'I'),
  ...word('vill', 'vill', 'verb', 'want (present)', { lemma: 'vilja' }),
  ...word('ha', 'ha', 'verb', 'have (infinitive)'),
  ...word('kan', 'kan', 'verb', 'can (present)', { lemma: 'kunna' }),
  ...word('fa', 'få', 'verb', 'get, may (infinitive)'),
  ...word('tar', 'tar', 'verb', 'take (present)', { lemma: 'ta' }),
};

const result = validateContentFiles(files);
if (result.errors.length > 0) {
  throw new Error(`miniContent fixture is invalid: ${JSON.stringify(result.errors)}`);
}

export const miniContent: Content = result.content;
