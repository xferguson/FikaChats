/** Lunch restaurant scenario (T9.4): registry, menu, content gates and a played round. */
import { describe, expect, it } from 'vitest';
import { validateContentFiles } from '../../content/validate';
import { parse } from '../../parser/parse';
import { starsFor } from '../../grading/stars';
import { answerQuestion } from '../questions';
import { rngFromSeed } from '../rng';
import { startRound, step, summarise } from '../round';
import { scenarioEntries, scenarioFor } from './index';
import { lunchScenario } from './lunch';

const files = import.meta.glob<unknown>('/content/**/*.json', { eager: true, import: 'default' });
const { content, errors } = validateContentFiles(
  Object.fromEntries(Object.entries(files).map(([path, value]) => [path.slice(1), value])),
);

const noun = (id: string) => content.nouns.find((n) => n.id === id);
const article = (id: string) =>
  (noun(id)?.servingGender ?? noun(id)?.gender) === 'neuter' ? 'ett' : 'en';
const lunchLines = (beat: string) =>
  content.lines.filter(
    (l) => l.scenario === 'lunch' && l.beat === beat && l.confidence === 'verified',
  );

describe('lunch registry entry', () => {
  it('is registered through the registry only, playable, after the café', () => {
    const entry = scenarioEntries.find((e) => e.id === 'lunch');
    expect(entry?.status).toBe('available');
    expect(entry?.order).toBeGreaterThan(1);
    expect(lunchScenario.id).toBe('lunch');
    expect(scenarioFor('lunch')).toBe(lunchScenario);
  });
});

describe('lunch content', () => {
  it('validates without errors', () => {
    expect(errors).toEqual([]);
  });

  it('menu items are verified nouns at believable prices, all in stock', () => {
    expect(lunchScenario.menu.length).toBeGreaterThanOrEqual(6);
    for (const m of lunchScenario.menu) {
      expect(noun(m.nounId)?.confidence).toBe('verified');
      expect(Number.isInteger(m.price)).toBe(true);
      expect(m.price).toBeGreaterThanOrEqual(10);
      expect(m.price).toBeLessThanOrEqual(150);
      expect(m.available).toBe(true);
    }
  });

  it.each([
    'greet',
    'order-prompt',
    'anything-else',
    'total',
    'pay-prompt',
    'bye',
    'not-understood',
    'answer-have-yes',
    'answer-have-no',
    'answer-price',
    'out-of-stock',
  ])('has at least 2 verified glossed lunch variants for beat %s', (beat) => {
    const lines = lunchLines(beat);
    expect(lines.length).toBeGreaterThanOrEqual(2);
    for (const l of lines) expect(l.glossEn.length).toBeGreaterThan(0);
  });

  it.each(['price', 'price-one', 'nudge-greet', 'nudge-order', 'nudge-pay'])(
    'has a verified lunch line for beat %s',
    (beat) => {
      expect(lunchLines(beat).length).toBeGreaterThanOrEqual(1);
    },
  );

  it('uses the {price} placeholder in total lines', () => {
    for (const l of lunchLines('total')) expect(l.sv).toContain('{price}');
  });

  it('declares greet, order and pay beats', () => {
    expect(lunchScenario.beats.map((b) => b.beat)).toEqual(['greet', 'order', 'pay']);
  });

  it('the goal is solvable: a main dish and the cheapest drink fit the budget', () => {
    const price = (id: string) =>
      lunchScenario.menu.find((m) => m.nounId === id)?.price ?? Infinity;
    expect(price('ratt') + price('vatten')).toBeLessThanOrEqual(lunchScenario.goal.budget ?? 0);
  });
});

describe('lunch menu questions', () => {
  const ids = lunchScenario.menu.map((m) => m.nounId);
  const understood = (input: string) => {
    const r = parse(input, { content, expectedIntents: ['ask-price', 'ask-have', 'order'] });
    return r.kind === 'understood' ? r : undefined;
  };

  it.each(ids)('%s: ordering, price and availability questions parse', (id) => {
    const n = noun(id);
    const order = understood(`Jag vill ha ${article(id)} ${n?.forms.indefSg ?? ''}`);
    expect(order?.intents[0]?.slots.map((s) => s.value)).toContain(id);
    const price = understood(`Vad kostar ${n?.forms.defSg ?? ''}?`);
    expect(price?.intents[0]?.intent).toBe('ask-price');
    const have = understood(`Har ni ${n?.forms.indefSg ?? ''}?`);
    expect(have?.intents[0]?.intent).toBe('ask-have');
  });

  it.each(ids)('%s: answers come from lunch lines', (id) => {
    const ctx = {
      menu: lunchScenario.menu,
      scenarioId: 'lunch',
      content,
      rng: rngFromSeed('L1'),
    };
    const slots = [{ slot: 'item', value: id }];
    const price = answerQuestion({ intent: 'ask-price', slots }, ctx);
    expect(price[0]?.text).toMatch(/\d/);
    expect(answerQuestion({ intent: 'ask-have', slots }, ctx)[0]?.text).toBeTruthy();
  });

  it('understands an order with the vegetarian adjective', () => {
    const r = understood('Jag vill ha en vegetarisk rätt');
    expect(r?.intents[0]?.slots.map((s) => s.value)).toContain('ratt');
    expect(r?.errors).toEqual([]);
  });
});

describe('lunch round', () => {
  const say = (
    state: ReturnType<typeof startRound>,
    text: string,
    twists: 'off' | 'out-of-stock',
  ) => step(state, text, { parse, content, twists });
  const categories = new Map(content.nouns.map((n) => [n.id, n.category]));

  it('plays greet, order, pay to three stars with twists off', () => {
    let s = startRound(lunchScenario, rngFromSeed('L7'), content);
    expect(s.turns[0]?.speaker).toBe('barista');
    for (const line of ['Hej', 'Jag vill ha en rätt och en kaffe', 'Jag betalar med kort']) {
      s = say(s, line, 'off');
    }
    expect(s.status).toBe('completed');
    const base = summarise(s, '2026-01-01T00:00:00Z', categories);
    expect(base.scenarioId).toBe('lunch');
    expect(base.taskCompleted).toBe(true);
    expect(starsFor(base.taskCompleted, base.errors)).toBe(3);
  });

  it('a forced out-of-stock twist announces a lunch line and lets the learner order again', () => {
    let s = startRound(lunchScenario, rngFromSeed('L7'), content);
    s = say(s, 'Hej', 'out-of-stock');
    s = say(s, 'Jag vill ha en rätt', 'out-of-stock');
    expect(s.turns.at(-1)?.text).toMatch(/slut/);
    expect(s.beat).toBe('order');
    expect(s.round.menu.some((m) => !m.available)).toBe(true);
  });
});
