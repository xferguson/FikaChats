import { describe, expect, it } from 'vitest';
import { miniContent } from '../test/fixtures/miniContent';
import type { Parse } from '../parser/types';
import type { Content } from '../content/validate';
import type { ParseResult, Scenario } from './types';
import { rngFromSeed } from './rng';
import { startRound, step, summarise } from './round';

const SCENARIO = 'fixture-counter';
const line = (id: string, beat: string) => ({
  id,
  scenario: SCENARIO,
  beat,
  sv: `sv-${id}`,
  glossEn: `en-${id}`,
  source: 'test fixture',
  confidence: 'verified' as const,
});

const content: Content = {
  ...miniContent,
  lines: [
    line('open-1', 'open'),
    line('ask-1', 'ask-prompt'),
    line('thanks-1', 'thanks-prompt'),
    line('bye-1', 'bye'),
    line('clarify-1', 'not-understood'),
  ],
};

/** A scenario defined only here: three beats with intents unlike the café's. */
const fixture: Scenario = {
  id: SCENARIO,
  menu: [],
  goal: { briefEn: 'Fixture goal.', budget: 0 },
  beats: [
    { beat: 'open', intent: 'greet' },
    { beat: 'ask', intent: 'ask-help', line: 'ask-prompt' },
    { beat: 'thanks', intent: 'thank', line: 'thanks-prompt' },
  ],
};

const ok = (intent: string): ParseResult => ({
  kind: 'understood',
  intents: [{ intent, slots: [] }],
  errors: [],
  tokens: [],
});
const stubs: Record<string, ParseResult> = {
  a: ok('greet'),
  b: ok('ask-help'),
  c: ok('thank'),
};
const parse: Parse = (input) =>
  stubs[input] ?? { kind: 'not-understood', tokens: [], reason: 'stub' };
const deps = { parse, content };

describe('scenario-declared beats', () => {
  it('plays a fixture scenario start to finish', () => {
    const s0 = startRound(fixture, rngFromSeed('K7Q2'), content);
    expect(s0.beat).toBe('open');
    expect(s0.turns[0]).toMatchObject({ text: 'sv-open-1' });

    const s1 = step(s0, 'a', deps);
    expect(s1.beat).toBe('ask');
    expect(s1.turns.at(-1)).toMatchObject({ text: 'sv-ask-1' });

    const miss = step(s1, 'a', deps);
    expect(miss.beat).toBe('ask');
    expect(miss.misses).toBe(1);

    const s2 = step(s1, 'b', deps);
    expect(s2.beat).toBe('thanks');
    expect(s2.turns.at(-1)).toMatchObject({ text: 'sv-thanks-1' });

    const s3 = step(s2, 'c', deps);
    expect(s3.status).toBe('completed');
    expect(s3.turns.at(-1)).toMatchObject({ text: 'sv-bye-1' });
    expect(summarise(s3, '2026-01-01T00:00:00Z').scenarioId).toBe(SCENARIO);
  });

  it('completes immediately for a scenario with no beats', () => {
    expect(startRound({ ...fixture, beats: [] }, rngFromSeed('K7Q2'), content).status).toBe(
      'completed',
    );
  });
});
