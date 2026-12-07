import { normalise } from './normalise';
import { tokenise } from './tokenise';

describe('normalise', () => {
  it('case-folds, strips punctuation and collapses whitespace', () => {
    expect(normalise('  Hej!!   Hej, ')).toBe('hej hej');
    expect(normalise('Kan jag få en kanelbulle?')).toBe('kan jag få en kanelbulle');
  });

  it('keeps å/ä/ö and does not silently correct a/o typed in their place', () => {
    expect(normalise('Äpple')).toBe('äpple');
    expect(normalise('apple')).toBe('apple');
    expect(normalise('fa')).toBe('fa');
  });

  it('returns an empty string for punctuation-only input', () => {
    expect(normalise('?!. ,')).toBe('');
  });
});

describe('tokenise', () => {
  it('keeps the raw text and the normalised form of each token', () => {
    expect(tokenise('Hej, hej!')).toEqual([
      { raw: 'Hej,', norm: 'hej' },
      { raw: 'hej!', norm: 'hej' },
    ]);
  });

  it('drops tokens that normalise to nothing', () => {
    expect(tokenise('hej ?! tack')).toHaveLength(2);
    expect(tokenise('')).toEqual([]);
  });
});
