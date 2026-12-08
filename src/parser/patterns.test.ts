import { validateContentFiles } from '../content/validate';
import { miniContent } from '../test/fixtures/miniContent';
import { buildLexicon } from './lexicon';
import { matchPattern } from './patterns';
import { tokenise } from './tokenise';

const lexicon = buildLexicon(miniContent);
const match = (pattern: string, input: string) =>
  matchPattern(pattern, tokenise(input), miniContent, lexicon);

describe('matchPattern', () => {
  it('matches literal words exactly and the whole utterance only', () => {
    expect(match('hej', 'hej')).toEqual([]);
    expect(match('hej', 'hej hej')).toBeUndefined();
    expect(match('hej hej', 'hej')).toBeUndefined();
  });

  it('supports [optional] words', () => {
    expect(match('[jag] vill ha {item}', 'vill ha en kaka')).toHaveLength(1);
    expect(match('[jag] vill ha {item}', 'jag vill ha en kaka')).toHaveLength(1);
    expect(match('[jag] vill', 'du vill')).toBeUndefined();
  });

  it('supports * filler, including zero words', () => {
    expect(match('hej * kaka', 'hej kaka')).toEqual([]);
    expect(match('hej * kaka', 'hej och så en kaka')).toEqual([]);
    expect(match('hej * kaka', 'hej och så en bulle')).toBeUndefined();
  });

  it('supports {slot=literal} and rejects other words', () => {
    expect(match('{method=kort}', 'kort')).toEqual([{ slot: 'method', value: 'kort' }]);
    expect(match('{method=kort}', 'swish')).toBeUndefined();
  });

  it('{item} accepts a bare noun, article, numeral or digits; rejects a lone numeral', () => {
    expect(match('{item}', 'kakor')).toEqual([{ slot: 'item', value: 'kaka', quantity: 1 }]);
    expect(match('{item}', 'tre kakor')).toEqual([{ slot: 'item', value: 'kaka', quantity: 3 }]);
    expect(match('{item}', 'två')).toBeUndefined();
    expect(match('{item}', 'en')).toBeUndefined();
    expect(match('{item}', '')).toBeUndefined();
  });

  it('fails when text follows a matched {item}', () => {
    expect(match('{item}', 'en kaka hej')).toBeUndefined();
  });
});

describe('matchPattern with real nouns', () => {
  const nounFiles = import.meta.glob<unknown>('/content/{nouns,words}/*.json', {
    eager: true,
    import: 'default',
  });
  const { content: real } = validateContentFiles(
    Object.fromEntries(Object.entries(nounFiles).map(([path, value]) => [path.slice(1), value])),
  );
  const realLexicon = buildLexicon(real);
  const realMatch = (pattern: string, input: string) =>
    matchPattern(pattern, tokenise(input), real, realLexicon);

  it('{items} accepts one item or an och-separated list', () => {
    expect(realMatch('{items}', 'en kanelbulle')).toEqual([
      { slot: 'item', value: 'kanelbulle', quantity: 1 },
    ]);
    expect(realMatch('{items}', 'en kanelbulle och två kakor')).toEqual([
      { slot: 'item', value: 'kanelbulle', quantity: 1 },
      { slot: 'item', value: 'kaka', quantity: 2 },
    ]);
    expect(realMatch('{items}', 'en kanelbulle och')).toBeUndefined();
    expect(realMatch('{items}', 'och en kanelbulle')).toBeUndefined();
  });

  it('{item} reads a container + substance ("ett glas vatten") as the substance', () => {
    expect(realMatch('{item}', 'ett glas vatten')).toEqual([
      { slot: 'item', value: 'vatten', quantity: 1 },
    ]);
    expect(realMatch('{item}', 'två glas mjölk')).toEqual([
      { slot: 'item', value: 'mjolk', quantity: 2 },
    ]);
  });

  it('does not chain bare nouns into one item', () => {
    expect(realMatch('{item}', 'kanelbulle kaka')).toBeUndefined();
  });
});
