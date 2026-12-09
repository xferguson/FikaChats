/** Walking-skeleton café scenario: greet -> order -> pay -> done, with a tiny fixed menu. */
import type { Scenario } from '../types';
import { cafeBeats } from './cafe.entry';

export const cafeScenario: Scenario = {
  id: 'cafe',
  menu: [
    { nounId: 'kanelbulle', price: 30, available: true },
    { nounId: 'kaka', price: 25, available: true },
    { nounId: 'smorgas', price: 55, available: true },
  ],
  goal: { briefEn: 'Greet the barista, order something to eat, and pay.', budget: 80 },
  beats: cafeBeats,
};
