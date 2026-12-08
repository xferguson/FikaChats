/** Minimum sizes for the parser coverage corpus (content/corpus/{greet,order,pay}.json). */
import { describe, expect, it } from 'vitest';
import { CorpusFile } from './schema';

const files = import.meta.glob<unknown>('/content/corpus/*.json', {
  eager: true,
  import: 'default',
});

const INTENTS = ['greet', 'order', 'pay'] as const;
/** Slice-3 intents (T3.6). */
const SLICE3 = ['size', 'here-or-togo', 'milk', 'yes-no', 'ask-price', 'ask-have'] as const;

const corpus = (intent: string): CorpusFile => {
  const entry = Object.entries(files).find(([path]) => path.endsWith(`/${intent}.json`));
  if (!entry) throw new Error(`missing content/corpus/${intent}.json`);
  return CorpusFile.parse(entry[1]);
};

describe('parser corpus counts', () => {
  it('order has >=40 accept entries', () => {
    expect(corpus('order').accept.length).toBeGreaterThanOrEqual(40);
  });
  it.each(['greet', 'pay'])('%s has >=10 accept entries', (intent) => {
    expect(corpus(intent).accept.length).toBeGreaterThanOrEqual(10);
  });
  it.each(INTENTS)('%s id and intent match the file name', (intent) => {
    const c = corpus(intent);
    expect(c.id).toBe(intent);
    expect(c.intent).toBe(intent);
  });
  it('has >=15 reject entries in total', () => {
    const total = INTENTS.reduce((n, i) => n + corpus(i).reject.length, 0);
    expect(total).toBeGreaterThanOrEqual(15);
  });
  it('has >=15 error entries covering gender, definiteness and number', () => {
    const all = INTENTS.flatMap((i) => corpus(i).errors);
    expect(all.length).toBeGreaterThanOrEqual(15);
    const types = new Set(all.flatMap((e) => e.expect.map((x) => x.type)));
    for (const t of ['gender', 'definiteness', 'number'] as const) expect(types).toContain(t);
  });
  it.each(INTENTS)('%s has no duplicate texts', (intent) => {
    const c = corpus(intent);
    const texts = [...c.accept, ...c.reject, ...c.errors].map((e) => e.text.toLowerCase());
    expect(new Set(texts).size).toBe(texts.length);
  });

  describe('slice-3 intents (T3.6)', () => {
    it.each(SLICE3)('%s id and intent match the file name', (intent) => {
      const c = corpus(intent);
      expect(c.id).toBe(intent);
      expect(c.intent).toBe(intent);
    });
    it.each(SLICE3)('%s has >=8 accept, >=3 reject and >=2 error entries', (intent) => {
      const c = corpus(intent);
      expect(c.accept.length).toBeGreaterThanOrEqual(8);
      expect(c.reject.length).toBeGreaterThanOrEqual(3);
      expect(c.errors.length).toBeGreaterThanOrEqual(2);
    });
    it.each(SLICE3)('%s has no duplicate texts', (intent) => {
      const c = corpus(intent);
      const texts = [...c.accept, ...c.reject, ...c.errors].map((e) => e.text.toLowerCase());
      expect(new Set(texts).size).toBe(texts.length);
    });
  });
});
