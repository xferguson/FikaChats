import { describe, expect, it } from 'vitest';
import type { FlaggedInput } from '../storage/types';
import { formatFlagsJson, formatFlagsText } from './format';

const flags: readonly FlaggedInput[] = [
  {
    text: 'x1',
    scenarioId: 's',
    beat: 'order',
    seed: 'seed-1',
    flaggedAt: '2026-12-08T10:00:00.000Z',
  },
  {
    text: 'x2',
    scenarioId: 's',
    beat: 'pay',
    seed: 'seed-2',
    flaggedAt: '2026-12-08T10:05:00.000Z',
  },
];

describe('export format', () => {
  it('formats flags as pretty JSON', () => {
    expect(formatFlagsJson(flags)).toMatchSnapshot();
    expect(JSON.parse(formatFlagsJson(flags))).toEqual({ flaggedInputs: flags, loggedMisses: [] });
  });

  it('formats flags as plain text', () => {
    expect(formatFlagsText(flags)).toMatchSnapshot();
  });

  it('includes logged misses', () => {
    const misses = [
      {
        text: 'm1',
        scenarioId: 's',
        beat: 'greet',
        seed: 'seed-3',
        missedAt: '2026-12-08T11:00:00.000Z',
      },
    ];
    expect(formatFlagsText([], misses)).toMatchSnapshot();
    expect(JSON.parse(formatFlagsJson([], misses)).loggedMisses).toEqual(misses);
  });

  it('handles the empty list', () => {
    expect(formatFlagsText([])).toBe('Inga flaggade inmatningar.');
    expect(JSON.parse(formatFlagsJson([]))).toEqual({ flaggedInputs: [], loggedMisses: [] });
  });

  it('does not mutate its input', () => {
    const copy = JSON.stringify(flags);
    formatFlagsText(flags);
    formatFlagsJson(flags);
    expect(JSON.stringify(flags)).toBe(copy);
  });
});
