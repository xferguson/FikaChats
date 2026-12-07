import { validateContentFiles, type Content } from '../content/validate';
import { miniContent } from '../test/fixtures/miniContent';
import { parse } from './parse';

// The real pattern files drive these tests (DRY: patterns are content).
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

const all = ['greet', 'order', 'pay'];
const run = (input: string, expectedIntents: readonly string[] = all) =>
  parse(input, { content, expectedIntents });

const intentOf = (input: string) => {
  const r = run(input);
  return r.kind === 'understood' ? r.intents[0] : undefined;
};

describe('parse: greet', () => {
  it.each(['Hej!', 'Hej hej', 'Hejsan'])('understands %s as greet', (text) => {
    expect(intentOf(text)).toEqual({ intent: 'greet', slots: [] });
  });
});

describe('parse: order', () => {
  it.each([
    ['En kanelbulle, tack', 'kanelbulle', 1],
    ['Jag vill ha två kakor', 'kaka', 2],
    ['Kan jag få en smörgås?', 'smorgas', 1],
    ['Jag tar ett äpple', 'apple', 1],
  ])('understands %s', (text, value, quantity) => {
    expect(intentOf(text)).toEqual({
      intent: 'order',
      slots: [{ slot: 'item', value, quantity }],
    });
  });

  it('reads digit quantities', () => {
    expect(intentOf('jag vill ha 3 kakor')?.slots).toEqual([
      { slot: 'item', value: 'kaka', quantity: 3 },
    ]);
  });
});

describe('parse: pay', () => {
  it.each(['Kort, tack', 'Jag betalar med kort'])('understands %s', (text) => {
    expect(intentOf(text)).toEqual({
      intent: 'pay',
      slots: [{ slot: 'method', value: 'kort' }],
    });
  });
});

describe('parse: not understood', () => {
  it.each(['', '   ', '?!', 'vad är klockan', 'jag vill ha', 'jag vill ha banan', 'tack'])(
    'rejects %j with a reason',
    (text) => {
      const r = run(text);
      expect(r.kind).toBe('not-understood');
      if (r.kind === 'not-understood') expect(r.reason.length).toBeGreaterThan(0);
    },
  );

  it('treats intents outside expectedIntents as not understood', () => {
    const r = run('Hej!', ['order']);
    expect(r.kind).toBe('not-understood');
    if (r.kind === 'not-understood') expect(r.reason).toContain('greet');
  });

  it('never throws on random strings and always reports no errors when understood', () => {
    let seed = 12345;
    const next = () => (seed = (seed * 1103515245 + 12345) % 2147483648);
    const alphabet = 'abc hejåäö ?!,.{}[]*\\ 0123456789tack kaka\n\t';
    for (let i = 0; i < 500; i++) {
      let s = '';
      const len = next() % 30;
      for (let j = 0; j < len; j++) s += alphabet[next() % alphabet.length] ?? '';
      const r = run(s);
      if (r.kind === 'understood') expect(r.errors).toEqual([]);
    }
  });

  it('returns tokens and empty errors when understood', () => {
    const r = run('Hej!');
    expect(r.kind).toBe('understood');
    if (r.kind === 'understood') {
      expect(r.errors).toEqual([]);
      expect(r.tokens).toEqual([{ raw: 'Hej!', norm: 'hej' }]);
    }
  });
});
