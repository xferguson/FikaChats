import { validateContentFiles, type Content } from '../content/validate';
import { miniContent } from '../test/fixtures/miniContent';
import { parse } from './parse';

const patternFiles = import.meta.glob('../../content/patterns/*.json', {
  eager: true,
  import: 'default',
}) as Record<string, unknown>;
const patterns = validateContentFiles(
  Object.fromEntries(
    Object.entries(patternFiles).map(([path, json]) => [
      `content/patterns/${path.split('/').pop() ?? ''}`,
      json,
    ]),
  ),
);
if (patterns.errors.length > 0) throw new Error(JSON.stringify(patterns.errors));
const content: Content = { ...miniContent, patterns: patterns.content.patterns };

const run = (input: string) =>
  parse(input, { content, expectedIntents: ['ask-price', 'ask-have', 'order'] });
const intentOf = (input: string) => {
  const r = run(input);
  return r.kind === 'understood' ? r.intents[0] : undefined;
};

describe('parse: ask-price', () => {
  it.each([
    ['Vad kostar en kanelbulle?', 'kanelbulle'],
    ['Hur mycket kostar kanelbullarna?', 'kanelbulle'],
    ['Vad kostar kakan, tack?', 'kaka'],
  ])('understands %s', (text, noun) => {
    const i = intentOf(text);
    expect(i?.intent).toBe('ask-price');
    expect(i?.slots.map((s) => s.value)).toEqual([noun]);
  });
});

describe('parse: ask-have', () => {
  it('understands Har ni kanelbullar?', () => {
    const i = intentOf('Har ni kanelbullar?');
    expect(i?.intent).toBe('ask-have');
    expect(i?.slots.map((s) => s.value)).toEqual(['kanelbulle']);
  });

  it('understands Har ni glutenfritt?', () => {
    expect(intentOf('Har ni glutenfritt?')).toEqual({
      intent: 'ask-have',
      slots: [{ slot: 'diet', value: 'glutenfritt' }],
    });
  });

  it('does not confuse questions with orders', () => {
    expect(intentOf('Jag vill ha en kanelbulle')?.intent).toBe('order');
  });
});
