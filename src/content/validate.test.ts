import { describe, expect, it } from 'vitest';
import { validateContentFiles } from './validate';

const kaffe = {
  id: 'kaffe',
  lemma: 'kaffe',
  gender: 'common',
  forms: { indefSg: 'kaffe', defSg: 'kaffet', indefPl: null, defPl: null },
  glossEn: 'coffee',
  source: 'https://svenska.se/saol/?sok=kaffe',
  confidence: 'verified',
};

describe('validateContentFiles', () => {
  it('accepts a valid noun file', () => {
    const result = validateContentFiles({ 'content/nouns/kaffe.json': kaffe });
    expect(result.errors).toEqual([]);
    expect(result.content.nouns).toHaveLength(1);
  });

  it('reports schema errors with the file path', () => {
    const result = validateContentFiles({
      'content/nouns/bad.json': { ...kaffe, id: 'bad', gender: 'masculine' },
    });
    expect(result.errors).toHaveLength(1);
    expect(result.errors[0]?.path).toBe('content/nouns/bad.json');
  });

  it('requires a source for every verified entry', () => {
    const result = validateContentFiles({
      'content/nouns/kaffe.json': { ...kaffe, source: '' },
    });
    expect(result.errors).toHaveLength(1);
  });

  it('requires the file name to match the entry id', () => {
    const result = validateContentFiles({ 'content/nouns/coffee.json': kaffe });
    expect(result.errors[0]?.message).toMatch(/file name/i);
  });

  it('rejects files in unknown content directories', () => {
    const result = validateContentFiles({ 'content/mystery/x.json': { id: 'x' } });
    expect(result.errors[0]?.message).toMatch(/unknown content directory/i);
  });

  it('accepts closed-class words and model answers', () => {
    const result = validateContentFiles({
      'content/words/ett.json': {
        id: 'ett',
        form: 'ett',
        pos: 'article',
        gender: 'neuter',
        number: 'singular',
        glossEn: 'a/an (neuter)',
        source: 'https://svenska.se/saol/?sok=ett',
        confidence: 'verified',
      },
      'content/words/tva.json': {
        id: 'tva',
        form: 'två',
        pos: 'numeral',
        value: 2,
        glossEn: 'two',
        source: 'https://svenska.se/saol/?sok=två',
        confidence: 'verified',
      },
      'content/models/cafe-order-1.json': {
        id: 'cafe-order-1',
        scenario: 'cafe',
        beat: 'order',
        sv: ['Jag tar en kanelbulle, tack.', 'Kan jag få en kanelbulle?'],
        glossEn: "I'll have a cinnamon bun, please.",
        source: 'idiom checked against svenska.se',
        confidence: 'verified',
      },
    });
    expect(result.errors).toEqual([]);
    expect(result.content.words).toHaveLength(2);
    expect(result.content.models).toHaveLength(1);
  });

  it('accepts an optional serving gender on nouns ("en kaffe" vs "kaffet")', () => {
    const result = validateContentFiles({
      'content/nouns/kaffe.json': { ...kaffe, gender: 'neuter', servingGender: 'common' },
    });
    expect(result.errors).toEqual([]);
  });

  it('rejects unknown keys (catches typos like "gendr")', () => {
    const result = validateContentFiles({ 'content/nouns/kaffe.json': { ...kaffe, gendr: 'x' } });
    expect(result.errors).toHaveLength(1);
  });

  it('rejects files outside any content directory', () => {
    const result = validateContentFiles({ 'stray.json': {} });
    expect(result.errors[0]?.message).toMatch(/unknown content directory ""/i);
  });

  it('reports root-level type errors (e.g. a file that is not an object)', () => {
    const result = validateContentFiles({ 'content/nouns/kaffe.json': 'kaffe' });
    expect(result.errors[0]?.message).toMatch(/^\(root\)/);
  });

  it('keeps uncertain entries out of the usable content but lists them for review', () => {
    const result = validateContentFiles({
      'content/nouns/kaffe.json': { ...kaffe, confidence: 'uncertain', notes: 'check defSg' },
    });
    expect(result.errors).toEqual([]);
    expect(result.content.nouns).toEqual([]);
    expect(result.uncertain).toEqual(['content/nouns/kaffe.json']);
  });

  it('validates barista lines, adjectives, patterns and corpus files', () => {
    const result = validateContentFiles({
      'content/adjectives/stor.json': {
        id: 'stor',
        lemma: 'stor',
        forms: { common: 'stor', neuter: 'stort', pluralOrDefinite: 'stora' },
        glossEn: 'big',
        source: 'https://svenska.se/saol/?sok=stor',
        confidence: 'verified',
      },
      'content/lines/cafe/greet-hej.json': {
        id: 'greet-hej',
        scenario: 'cafe',
        beat: 'greet',
        sv: 'Hej! Vad får det lov att vara?',
        glossEn: 'Hi! What can I get you?',
        source: 'model-generated; idiom checked against svenska.se',
        confidence: 'verified',
      },
      'content/patterns/order-basic.json': {
        id: 'order-basic',
        intent: 'order',
        patterns: ['jag vill ha {item}', 'kan jag få {item}'],
      },
      'content/corpus/order.json': {
        id: 'order',
        intent: 'order',
        accept: [{ text: 'En kaffe, tack.' }],
        reject: [{ text: 'Var ligger stationen?' }],
        errors: [{ text: 'Ett kaffe, tack.', expect: [{ type: 'gender', word: 'kaffe' }] }],
      },
    });
    expect(result.errors).toEqual([]);
    expect(result.content.adjectives).toHaveLength(1);
    expect(result.content.lines).toHaveLength(1);
    expect(result.content.patterns).toHaveLength(1);
    expect(result.content.corpus).toHaveLength(1);
  });
});
