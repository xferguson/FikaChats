import { miniContent } from '../test/fixtures/miniContent';
import { buildLexicon } from './lexicon';

const lexicon = buildLexicon(miniContent);

describe('buildLexicon', () => {
  it('maps every noun form to its lemma, number, definiteness and gender', () => {
    expect(lexicon.get('kanelbullar')).toEqual([
      {
        entryId: 'kanelbulle',
        lemma: 'kanelbulle',
        pos: 'noun',
        gender: 'common',
        definiteness: 'indefinite',
        number: 'plural',
      },
    ]);
    const forms = ['kanelbulle', 'kanelbullen', 'kanelbullar', 'kanelbullarna'];
    for (const form of forms) expect(lexicon.get(form)?.[0]?.entryId).toBe('kanelbulle');
    expect(lexicon.get('kanelbullen')?.[0]).toMatchObject({
      definiteness: 'definite',
      number: 'singular',
    });
  });

  it('includes closed-class words, with numeral/article parts of speech', () => {
    expect(lexicon.get('två')?.[0]).toMatchObject({ entryId: 'tva', pos: 'numeral' });
    expect(lexicon.get('ett')?.[0]).toMatchObject({ pos: 'article', gender: 'neuter' });
    expect(lexicon.get('vill')?.[0]).toMatchObject({ pos: 'other', lemma: 'vilja' });
  });

  it('skips null noun forms and returns undefined for unknown words', () => {
    expect(lexicon.get('bananrobot')).toBeUndefined();
    const first = miniContent.nouns[0];
    if (first === undefined) throw new Error('fixture has no nouns');
    const content = {
      ...miniContent,
      nouns: [{ ...first, forms: { indefSg: 'x', defSg: 'xet', indefPl: null, defPl: null } }],
    };
    const small = buildLexicon(content);
    expect(small.get('xet')).toHaveLength(1);
    expect([...small.keys()]).not.toContain('null');
  });
});
