import { describe, expect, it } from 'vitest';
import { scenarioEntries } from './index';

describe('scenario registry', () => {
  it('discovers entries sorted by order with unique ids', () => {
    const ids = scenarioEntries.map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids[0]).toBe('cafe');
    const orders = scenarioEntries.map((e) => e.order);
    expect(orders).toEqual([...orders].sort((a, b) => a - b));
  });

  it('has the café available and others coming soon', () => {
    expect(scenarioEntries.find((e) => e.id === 'cafe')?.status).toBe('available');
    expect(scenarioEntries.some((e) => e.status === 'soon')).toBe(true);
  });
});
