/**
 * Café scenario: greet -> order -> pay over the full v2 fika menu (T9.2): hot drinks, cold drinks,
 * bakery, and sandwiches/lunch. Prices are whole kronor, in the ranges a Swedish café charges.
 * Swedish names live only in content/nouns, keyed by noun id. The original three items stay first
 * (other tests and tasks address `menu[0]`). Per-round 8-10 item draws and category goals come
 * from `generateRound` (src/engine/generate.ts).
 */
import type { Scenario } from '../types';
import { cafeBeats } from './cafe.entry';

const item = (nounId: string, price: number) => ({ nounId, price, available: true }) as const;

export const cafeScenario: Scenario = {
  id: 'cafe',
  menu: [
    item('kanelbulle', 30),
    item('kaka', 25),
    item('smorgas', 55),
    // Varma drycker
    item('kaffe', 35),
    item('bryggkaffe', 32),
    item('espresso', 38),
    item('cappuccino', 45),
    item('latte', 48),
    item('te', 32),
    // Kalla drycker
    item('lask', 30),
    item('juice', 35),
    item('mineralvatten', 28),
    item('mjolk', 25),
    item('vatten', 20),
    // Fika och bakverk
    item('kardemummabulle', 32),
    item('chokladboll', 28),
    item('mazarin', 35),
    item('prinsesstarta', 55),
    item('sockerkaka', 28),
    item('wienerbrod', 38),
    item('muffins', 38),
    item('bakverk', 35),
    // Mackor och lunch
    item('ostmacka', 50),
    item('skinkmacka', 55),
    item('raksmorgas', 85),
    item('croissant', 45),
    item('sallad', 79),
    item('soppa', 75),
  ],
  goal: { briefEn: 'Greet the barista, order something to eat, and pay.', budget: 80 },
  beats: cafeBeats,
};

/** Picked up by the playable-scenario registry (`playable.ts`). */
export const scenario = cafeScenario;
