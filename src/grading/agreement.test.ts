import { CorpusFile } from '../content/schema';
import { type Content, validateContentFiles } from '../content/validate';
import { parse } from '../parser/parse';
import { tokenise } from '../parser/tokenise';
import { checkAgreement } from './agreement';

const raw = import.meta.glob<unknown>('/content/**/*.json', { eager: true, import: 'default' });

/**
 * Real content, with `uncertain` entries admitted: grammar checking needs the noun's forms even
 * where the entry is not yet verified for use in rounds (e.g. kaffe, latte).
 */
const admit = (value: unknown): unknown =>
  typeof value === 'object' && value !== null && 'confidence' in value
    ? { ...value, confidence: 'verified' }
    : value;

const result = validateContentFiles(
  Object.fromEntries(Object.entries(raw).map(([path, value]) => [path.slice(1), admit(value)])),
);
if (result.errors.length > 0) throw new Error(JSON.stringify(result.errors));
const content: Content = result.content;

const noun = (id: string) => {
  const found = content.nouns.find((n) => n.id === id);
  if (found === undefined) throw new Error(`fixture noun missing: ${id}`);
  return found;
};
const word = (id: string) => {
  const found = content.words.find((w) => w.id === id);
  if (found === undefined) throw new Error(`fixture word missing: ${id}`);
  return found;
};

const check = (text: string) => checkAgreement(tokenise(text), content);

const en = word('en').form;
const ett = word('ett').form;
const tva = word('tva').form;
const bulle = noun('kanelbulle');
const apple = noun('apple');
const kaffe = noun('kaffe');
const glas = noun('glas');
const bullePl = bulle.forms.indefPl ?? '';

describe('checkAgreement: gender', () => {
  it('flags the wrong article for a common noun', () => {
    expect(check(`${ett} ${bulle.forms.indefSg}`)).toEqual([{ type: 'gender', word: ett }]);
  });
  it('flags the wrong article for a neuter noun', () => {
    expect(check(`${en} ${apple.forms.indefSg}`)).toEqual([{ type: 'gender', word: en }]);
  });
  it('accepts correct articles', () => {
    expect(check(`${en} ${bulle.forms.indefSg}`)).toEqual([]);
    expect(check(`${ett} ${apple.forms.indefSg}`)).toEqual([]);
  });
  it('respects servingGender', () => {
    expect(check(`${en} ${kaffe.forms.indefSg}`)).toEqual([]);
    expect(check(`${ett} ${kaffe.forms.indefSg}`)).toEqual([]);
  });
});

describe('checkAgreement: definiteness and number', () => {
  it('flags an indefinite article with a definite noun', () => {
    expect(check(`${en} ${bulle.forms.defSg}`)).toEqual([
      { type: 'definiteness', word: bulle.forms.defSg },
    ]);
  });
  it('reports gender and definiteness together', () => {
    expect(check(`${ett} ${bulle.forms.defSg}`)).toEqual([
      { type: 'gender', word: ett },
      { type: 'definiteness', word: bulle.forms.defSg },
    ]);
  });
  it('flags a singular noun after a numeral above one', () => {
    expect(check(`${tva} ${bulle.forms.indefSg}`)).toEqual([
      { type: 'number', word: bulle.forms.indefSg },
    ]);
  });
  it('flags a digit quantity above one with a singular noun', () => {
    expect(check(`3 ${bulle.forms.indefSg}`)).toEqual([
      { type: 'number', word: bulle.forms.indefSg },
    ]);
  });
  it('flags a definite noun after a numeral', () => {
    expect(check(`${tva} ${bulle.forms.defSg}`)).toEqual([
      { type: 'definiteness', word: bulle.forms.defSg },
    ]);
  });
  it('accepts plural after numerals and a singular after one', () => {
    expect(check(`${tva} ${bullePl}`)).toEqual([]);
    expect(check(`1 ${bulle.forms.indefSg}`)).toEqual([]);
  });
  it('accepts a plural-identical form (glas) after a numeral', () => {
    expect(check(`${tva} ${glas.forms.indefSg}`)).toEqual([]);
  });
  it('flags a plural noun after a singular article', () => {
    expect(check(`${en} ${bullePl}`)).toEqual([{ type: 'number', word: bullePl }]);
  });
  it('does not flag mass nouns without a plural after a numeral', () => {
    expect(check(`${tva} ${kaffe.forms.indefSg}`)).toEqual([]);
  });
});

describe('checkAgreement: robustness', () => {
  it('returns nothing for empty, unknown or unrelated input', () => {
    expect(check('')).toEqual([]);
    expect(check('blorp flarp')).toEqual([]);
    expect(check(en)).toEqual([]);
    expect(check(`${bulle.forms.indefSg} ${en}`)).toEqual([]);
  });
  it('de-duplicates and carries no position', () => {
    const out = check(`${ett} ${bulle.forms.indefSg} ${ett} ${bulle.forms.indefSg}`);
    expect(out).toEqual([{ type: 'gender', word: ett }]);
    expect(Object.keys(out[0] ?? {}).sort()).toEqual(['type', 'word']);
  });
  it('does not mutate its inputs', () => {
    const tokens = tokenise(`${ett} ${bulle.forms.indefSg}`);
    const frozen = JSON.stringify(tokens);
    checkAgreement(tokens, content);
    expect(JSON.stringify(tokens)).toBe(frozen);
  });
});

describe('checkAgreement: adjectives', () => {
  const adj = (id: string) => {
    const found = content.adjectives.find((a) => a.id === id);
    if (found === undefined) throw new Error(`fixture adjective missing: ${id}`);
    return found.forms;
  };
  const stor = adj('stor');
  const varm = adj('varm');

  it('accepts the matching form for each gender', () => {
    expect(check(`${en} ${stor.common} ${bulle.forms.indefSg}`)).toEqual([]);
    expect(check(`${ett} ${stor.neuter} ${apple.forms.indefSg}`)).toEqual([]);
  });
  it('flags a gender mismatch between adjective and noun', () => {
    expect(check(`${en} ${stor.neuter} ${bulle.forms.indefSg}`)).toEqual([
      { type: 'agreement', word: stor.neuter },
    ]);
    expect(check(`${ett} ${stor.common} ${apple.forms.indefSg}`)).toEqual([
      { type: 'agreement', word: stor.common },
    ]);
  });
  it('follows the article for nouns with a serving gender', () => {
    expect(check(`${en} ${stor.common} ${kaffe.forms.indefSg}`)).toEqual([]);
    expect(check(`${ett} ${stor.neuter} ${kaffe.forms.indefSg}`)).toEqual([]);
    expect(check(`${en} ${stor.neuter} ${kaffe.forms.indefSg}`)).toEqual([
      { type: 'agreement', word: stor.neuter },
    ]);
  });
  it('accepts the plural form after a numeral and flags singular forms', () => {
    expect(check(`${tva} ${stor.pluralOrDefinite} ${bullePl}`)).toEqual([]);
    expect(check(`${tva} ${stor.common} ${bullePl}`)).toEqual([
      { type: 'agreement', word: stor.common },
    ]);
    expect(check(`3 ${varm.neuter} ${bullePl}`)).toEqual([
      { type: 'agreement', word: varm.neuter },
    ]);
  });
  it('flags a plural adjective before a singular noun', () => {
    expect(check(`${en} ${stor.pluralOrDefinite} ${bulle.forms.indefSg}`)).toEqual([
      { type: 'agreement', word: stor.pluralOrDefinite },
    ]);
  });
  it('still reports article and noun errors across an adjective', () => {
    expect(check(`${ett} ${stor.common} ${bulle.forms.indefSg}`)).toEqual([
      { type: 'gender', word: ett },
    ]);
    expect(check(`${en} ${stor.common} ${bullePl}`)).toEqual([{ type: 'number', word: bullePl }]);
    expect(check(`${en} ${stor.common} ${bulle.forms.defSg}`)).toEqual([
      { type: 'definiteness', word: bulle.forms.defSg },
    ]);
  });
  it('checks adjectives without a determiner by the noun', () => {
    expect(check(`${varm.common} ${bulle.forms.indefSg}`)).toEqual([]);
    expect(check(`${varm.neuter} ${bulle.forms.indefSg}`)).toEqual([
      { type: 'agreement', word: varm.neuter },
    ]);
  });
  it('produces no errors for any accept phrase in the corpus', () => {
    const phrases = content.corpus.flatMap((c) => c.accept.map((a) => a.text));
    const flagged = phrases.filter((t) => check(t).length > 0);
    expect(flagged).toEqual([]);
  });
});

describe('adjective-agreement corpus file', () => {
  const file = content.corpus.find((c) => c.id === 'adjective-agreement');
  it('has at least 12 error and 12 correct entries', () => {
    expect(file?.errors.length ?? 0).toBeGreaterThanOrEqual(12);
    expect(file?.accept.length ?? 0).toBeGreaterThanOrEqual(12);
  });
});

describe('parse wiring', () => {
  it('reports errors on understood input', () => {
    const r = parse(`Jag vill ha ${ett} ${bulle.forms.indefSg}`, {
      content,
      expectedIntents: ['order'],
    });
    expect(r.kind === 'understood' && r.errors).toEqual([{ type: 'gender', word: ett }]);
  });
});

describe('corpus recall gate', () => {
  const cases = content.corpus.flatMap((c) =>
    CorpusFile.parse(c).errors.map((e) => ({ intent: c.intent, ...e })),
  );
  const nounForms = new Set(
    content.nouns.flatMap((n) => Object.values(n.forms).filter((f) => f !== null)),
  );
  // Entries about nouns absent from content/nouns cannot be checked until that content exists.
  const checkable = cases.filter((c) =>
    c.expect.every((x) => x.type === 'gender' || nounForms.has(x.word)),
  );

  it('has corpus error cases to check', () => {
    expect(checkable.length).toBeGreaterThanOrEqual(15);
  });

  it.each(checkable.map((c) => [c.text, c] as const))(
    'reports exactly the errors for %s',
    (_t, c) => {
      const norm = (list: readonly { type: string; word: string }[]) =>
        list.map((e) => `${e.type}:${e.word.toLowerCase()}`).sort();
      expect(norm(checkAgreement(tokenise(c.text), content))).toEqual(norm(c.expect));
      // Where the parser already understands the sentence, its errors are the same.
      const r = parse(c.text, { content, expectedIntents: [c.intent] });
      if (r.kind === 'understood') expect(norm(r.errors)).toEqual(norm(c.expect));
    },
  );
});
