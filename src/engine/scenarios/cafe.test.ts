import { describe, expect, it } from 'vitest';
import { validateContentFiles } from '../../content/validate';
import { cafeScenario } from './cafe';

const files = import.meta.glob<unknown>('/content/**/*.json', { eager: true, import: 'default' });
const { content } = validateContentFiles(
  Object.fromEntries(Object.entries(files).map(([path, value]) => [path.slice(1), value])),
);

describe('cafeScenario menu (T9.2)', () => {
  const ids = cafeScenario.menu.map((m) => m.nounId);

  it('offers every categorised noun exactly once, 25-30 items', () => {
    const categorised = content.nouns.filter((n) => n.category !== undefined).map((n) => n.id);
    expect([...ids].sort()).toEqual([...categorised].sort());
    expect(ids.length).toBeGreaterThanOrEqual(25);
    expect(ids.length).toBeLessThanOrEqual(30);
  });

  it('has believable whole-kronor prices and everything in stock', () => {
    for (const item of cafeScenario.menu) {
      expect(Number.isInteger(item.price)).toBe(true);
      expect(item.price).toBeGreaterThanOrEqual(15);
      expect(item.price).toBeLessThanOrEqual(100);
      expect(item.available).toBe(true);
    }
  });

  it('keeps the original three items at their original prices', () => {
    const price = (id: string) => cafeScenario.menu.find((m) => m.nounId === id)?.price;
    expect(price('kanelbulle')).toBe(30);
    expect(price('kaka')).toBe(25);
    expect(price('smorgas')).toBe(55);
  });
});
