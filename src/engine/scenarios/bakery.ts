/**
 * Bakery scenario (T9.3): greet -> order -> pay at a bakery counter. Quantities and bread matter
 * more than drinks ("tre kanelbullar och ett formbröd"). Prices are whole kronor. Swedish names
 * live only in content/nouns, keyed by noun id; barista lines live in content/lines/bakery.
 *
 * The machine-checked goal is three sweet items (the existing `sweet` category) within budget;
 * bread items are uncategorised bakery-only nouns, so the loaf in the brief is not machine-checked.
 */
import type { Scenario, ScenarioBeat } from '../types';

const item = (nounId: string, price: number) => ({ nounId, price, available: true }) as const;

export const bakeryBeats: readonly ScenarioBeat[] = [
  { beat: 'greet', intent: 'greet' },
  { beat: 'order', intent: 'order', line: 'order-prompt' },
  { beat: 'pay', intent: 'pay', line: 'pay-prompt' },
];

export const bakeryScenario: Scenario = {
  id: 'bakery',
  menu: [
    // Bröd
    item('limpa', 45),
    item('formbrod', 42),
    item('baguette', 38),
    item('fralla', 12),
    // Bullar och bakverk
    item('kanelbulle', 32),
    item('kardemummabulle', 34),
    item('wienerbrod', 40),
  ],
  goal: {
    briefEn: 'You have 150 kr. Buy three sweet buns or pastries and a loaf of bread to take home.',
    budget: 150,
    requirements: [{ category: 'sweet', quantity: 3 }],
  },
  beats: bakeryBeats,
};
