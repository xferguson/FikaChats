import { describe, expect, it } from 'vitest';
import { scenarioEntries } from './index';

describe('scenario registry', () => {
  it('discovers entries sorted by order within each status group, with unique ids', () => {
    const ids = scenarioEntries.map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids[0]).toBe('cafe');
    for (const status of ['available', 'soon'] as const) {
      const orders = scenarioEntries.filter((e) => e.status === status).map((e) => e.order);
      expect(orders).toEqual([...orders].sort((a, b) => a - b));
    }
  });

  it('has the café available and others coming soon', () => {
    expect(scenarioEntries.find((e) => e.id === 'cafe')?.status).toBe('available');
    expect(scenarioEntries.some((e) => e.status === 'soon')).toBe(true);
  });

  it('lists playable scenarios first in a stable order, coming-soon last', () => {
    const statuses = scenarioEntries.map((e) => e.status);
    const firstSoon = statuses.indexOf('soon');
    expect(firstSoon).toBeGreaterThan(-1);
    expect(statuses.slice(firstSoon).every((s) => s === 'soon')).toBe(true);
    expect(scenarioEntries.slice(0, firstSoon).map((e) => e.id)).toEqual([
      'cafe',
      'lunch',
      'bakery',
    ]);
  });
});
