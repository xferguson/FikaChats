import { describe, expect, it } from 'vitest';
import { loadContent } from '../content/load';
import type { Content } from '../content/validate';
import { cafeBeats } from '../engine/scenarios/cafe.entry';
import type { RoundState } from '../engine/types';
import { renderModels } from './models';

const { content } = loadContent();

const noun = (id: string) => {
  const n = content.nouns.find((x) => x.id === id);
  if (!n) throw new Error(`missing noun ${id}`);
  return n;
};

const state = (over: Partial<RoundState> = {}): RoundState => ({
  round: {
    scenarioId: 'cafe',
    seed: 'K7Q2',
    menu: [{ nounId: 'kanelbulle', price: 30, available: true }],
    goal: { briefEn: 'x' },
    beats: cafeBeats,
  },
  beat: 'done',
  turns: [],
  order: [{ nounId: 'kanelbulle', quantity: 1 }],
  misses: 0,
  status: 'completed',
  ...over,
});

const answersFor = (s: RoundState, beat: string, c: Content = content) =>
  renderModels(s, c).find((b) => b.beat === beat)?.answers ?? [];

describe('model answer content', () => {
  it.each(['greet', 'order', 'pay'])('has at least 3 verified cafe models for beat %s', (beat) => {
    const files = content.models.filter((m) => m.scenario === 'cafe' && m.beat === beat);
    expect(files.length).toBeGreaterThanOrEqual(3);
  });
});

describe('renderModels', () => {
  it('is locked (empty) until the round is complete', () => {
    expect(renderModels(state({ status: 'in-progress', beat: 'order' }), content)).toEqual([]);
  });

  it('returns the greet, order and pay beats, in order, with at most 3 answers each', () => {
    const blocks = renderModels(state(), content);
    expect(blocks.map((b) => b.beat)).toEqual(['greet', 'order', 'pay']);
    for (const b of blocks) {
      expect(b.answers.length).toBeGreaterThanOrEqual(2);
      expect(b.answers.length).toBeLessThanOrEqual(3);
    }
  });

  it('fills {item} with article and indefinite form from the lexicon', () => {
    const n = noun('kanelbulle');
    const article = content.words.find(
      (w) => w.pos === 'article' && w.definiteness === 'indefinite' && w.gender === n.gender,
    );
    const answers = answersFor(state(), 'order');
    expect(answers.length).toBeGreaterThan(0);
    for (const a of answers) {
      expect(a.sv).toContain(`${article?.form} ${n.forms.indefSg}`);
      expect(a.sv).not.toContain('{');
      expect(a.glossEn).toContain(n.glossEn);
      expect(a.glossEn).not.toContain('{');
    }
  });

  it('uses the serving gender where it differs (kaffe)', () => {
    const n = noun('kaffe');
    const gender = n.servingGender ?? n.gender;
    const article = content.words.find(
      (w) => w.pos === 'article' && w.definiteness === 'indefinite' && w.gender === gender,
    );
    const s = state({ order: [{ nounId: 'kaffe', quantity: 1 }] });
    for (const a of answersFor(s, 'order'))
      expect(a.sv).toContain(`${article?.form} ${n.forms.indefSg}`);
  });

  it('uses a numeral and the plural form for quantities above one', () => {
    const n = noun('kanelbulle');
    const two = content.words.find((w) => w.pos === 'numeral' && w.value === 2);
    const s = state({ order: [{ nounId: 'kanelbulle', quantity: 2 }] });
    for (const a of answersFor(s, 'order'))
      expect(a.sv).toContain(`${two?.form} ${n.forms.indefPl}`);
  });

  it('is deterministic for the same round and varies with the seed', () => {
    expect(renderModels(state(), content)).toEqual(renderModels(state(), content));
    const other = state({ round: { ...state().round, seed: 'ZZZZ' } });
    expect(renderModels(other, content)).not.toEqual(renderModels(state(), content));
  });

  it('skips the order beat gracefully when nothing was ordered, and never throws on empty content', () => {
    const blocks = renderModels(state({ order: [] }), content);
    expect(blocks.find((b) => b.beat === 'order')).toBeUndefined();
    expect(renderModels(state(), { ...content, models: [] })).toEqual([]);
  });

  it('does not mutate its arguments', () => {
    const s = state();
    const copy = JSON.stringify(s);
    renderModels(s, content);
    expect(JSON.stringify(s)).toBe(copy);
  });
});
