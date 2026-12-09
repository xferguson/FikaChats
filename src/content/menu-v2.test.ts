/**
 * Café menu v2 (T9.2): a realistic 25-30 item menu. Swedish forms are never retyped here: the
 * phrases under test are built from the forms in content/nouns.
 */
import { describe, expect, it } from 'vitest';
import { generateRound } from '../engine/generate';
import { answerQuestion } from '../engine/questions';
import { rngFromSeed, seedFromNumber } from '../engine/rng';
import { parse } from '../parser/parse';
import { validateContentFiles } from './validate';

const files = import.meta.glob<unknown>('/content/**/*.json', { eager: true, import: 'default' });
const { content, errors } = validateContentFiles(
  Object.fromEntries(Object.entries(files).map(([path, value]) => [path.slice(1), value])),
);

/** Ids of the nouns added by T9.2 (ids are ascii kebab-case, not Swedish forms). */
const NEW_IDS = [
  'bryggkaffe',
  'espresso',
  'lask',
  'mineralvatten',
  'mazarin',
  'prinsesstarta',
  'sockerkaka',
  'wienerbrod',
  'ostmacka',
  'skinkmacka',
  'raksmorgas',
] as const;

const noun = (id: string) => content.nouns.find((n) => n.id === id);
const article = (id: string) =>
  (noun(id)?.servingGender ?? noun(id)?.gender) === 'neuter' ? 'ett' : 'en';
const capitalise = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

describe('menu v2 content', () => {
  it('validates without errors', () => {
    expect(errors).toEqual([]);
  });

  it.each(NEW_IDS)('%s is a verified, categorised noun', (id) => {
    expect(noun(id)?.confidence).toBe('verified');
    expect(noun(id)?.category).toBeDefined();
  });

  it('has 25-30 categorised nouns, with every category well stocked', () => {
    const categorised = content.nouns.filter((n) => n.category !== undefined);
    expect(categorised.length).toBeGreaterThanOrEqual(25);
    expect(categorised.length).toBeLessThanOrEqual(30);
    for (const c of ['hot-drink', 'cold-drink', 'sweet', 'savoury'] as const) {
      expect(categorised.filter((n) => n.category === c).length).toBeGreaterThanOrEqual(4);
    }
  });
});

describe('menu v2 rounds', () => {
  const rounds = Array.from({ length: 500 }, (_, i) =>
    generateRound(rngFromSeed(seedFromNumber(i)), content),
  );

  it('draws 8-10 items per round for every seed', () => {
    for (const round of rounds) {
      expect(round).toBeDefined();
      const n = round?.menu.length ?? 0;
      expect(n).toBeGreaterThanOrEqual(8);
      expect(n).toBeLessThanOrEqual(10);
    }
  });

  it('draws on the whole pool across seeds', () => {
    const seen = new Set(rounds.flatMap((r) => r?.menu.map((m) => m.nounId) ?? []));
    for (const id of NEW_IDS) expect(seen.has(id)).toBe(true);
    expect(seen.size).toBeGreaterThanOrEqual(25);
  });
});

describe('menu v2 parsing and questions', () => {
  const understood = (input: string) => {
    const r = parse(input, { content, expectedIntents: ['ask-price', 'ask-have', 'order'] });
    return r.kind === 'understood' ? r : undefined;
  };

  it.each(NEW_IDS)('%s: ordering, price and availability questions parse', (id) => {
    const n = noun(id);
    expect(n).toBeDefined();
    const order = understood(`Jag vill ha ${article(id)} ${n?.forms.indefSg ?? ''}`);
    expect(order?.intents[0]?.intent).toBe('order');
    expect(order?.intents[0]?.slots.map((s) => s.value)).toContain(id);
    expect(order?.errors).toEqual([]);
    const price = understood(`Vad kostar ${n?.forms.defSg ?? ''}?`);
    expect(price?.intents[0]?.intent).toBe('ask-price');
    expect(price?.intents[0]?.slots.map((s) => s.value)).toEqual([id]);
    const have = understood(`Har ni ${n?.forms.indefSg ?? ''}?`);
    expect(have?.intents[0]?.intent).toBe('ask-have');
    expect(have?.intents[0]?.slots.map((s) => s.value)).toEqual([id]);
  });

  it.each(NEW_IDS)('%s: price answer uses the definite form; out of stock says no', (id) => {
    const ctx = (available: boolean) => ({
      menu: [{ nounId: id, price: 42, available }],
      scenarioId: 'cafe',
      content,
      rng: rngFromSeed('T92'),
    });
    const ask = (intent: string, available: boolean) =>
      answerQuestion({ intent, slots: [{ slot: 'item', value: id }] }, ctx(available));
    const price = ask('ask-price', true);
    expect(price[0]?.text).toContain(capitalise(noun(id)?.forms.defSg ?? ''));
    expect(price[0]?.text).toContain('42');
    expect(ask('ask-have', false)[0]?.text).toMatch(/^Nej, tyvärr/);
  });
});
