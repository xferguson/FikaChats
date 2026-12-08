import { describe, expect, it } from 'vitest';
import { loadContent } from '../../content/load';
import { parse } from '../../parser/parse';

const loaded = loadContent();
const slots = (input: string, intent: string) => {
  const r = parse(input, { content: loaded.content, expectedIntents: [intent] });
  return r.kind === 'understood' ? (r.intents[0]?.slots.map((s) => [s.slot, s.value]) ?? []) : null;
};

describe('clarifying-answer intents (real content)', () => {
  it('size', () => {
    expect(slots('Liten', 'size')).toEqual([['size', 'liten']]);
    expect(slots('en stor tack', 'size')).toEqual([['size', 'stor']]);
    expect(slots('banan', 'size')).toBeNull();
  });
  it('here-or-togo', () => {
    expect(slots('Här', 'here-or-togo')).toEqual([['where', 'här']]);
    expect(slots('Jag tar den med', 'here-or-togo')).toEqual([['where', 'med']]);
    expect(slots('ta med', 'here-or-togo')).toEqual([['where', 'med']]);
    expect(slots('banan', 'here-or-togo')).toBeNull();
  });
  it('milk', () => {
    expect(slots('Havremjölk', 'milk')).toEqual([['milk', 'havremjölk']]);
    expect(slots('Vanlig mjölk, tack', 'milk')).toEqual([['milk', 'mjölk']]);
    expect(slots('Ingen mjölk', 'milk')).toEqual([['milk', 'ingen']]);
    expect(slots('banan', 'milk')).toBeNull();
  });
  it('yes-no', () => {
    expect(slots('Ja', 'yes-no')).toEqual([['answer', 'ja']]);
    expect(slots('Ja tack', 'yes-no')).toEqual([['answer', 'ja']]);
    expect(slots('Nej tack', 'yes-no')).toEqual([['answer', 'nej']]);
    expect(slots('Det var allt', 'yes-no')).toEqual([['answer', 'allt']]);
    expect(slots('banan', 'yes-no')).toBeNull();
  });
});
