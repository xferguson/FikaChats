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
