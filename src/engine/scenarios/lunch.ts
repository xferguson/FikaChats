/**
 * Lunch restaurant scenario (T9.4): greet -> order -> pay at a lunch counter. The menu is the main
 * dish, soup, salad, bread and drinks, in whole kronor typical for a Swedish lunch. Swedish names
 * live only in content/nouns, keyed by noun id. The goal is budget-based: the main dish ("rätt")
 * is deliberately uncategorised so the café menu and its generator stay untouched.
 */
import type { Scenario } from '../types';
import { lunchBeats } from './lunch.entry';

const item = (nounId: string, price: number) => ({ nounId, price, available: true }) as const;

export const lunchScenario: Scenario = {
  id: 'lunch',
  menu: [
    item('ratt', 119),
    item('sallad', 99),
    item('soppa', 89),
    item('brod', 15),
    item('kaffe', 25),
    item('vatten', 20),
    item('lask', 30),
    item('mineralvatten', 28),
  ],
  goal: {
    briefEn: 'You have 150 kr. Order a main dish and a drink, then pay.',
    budget: 150,
  },
  beats: lunchBeats,
};

/** Picked up by the playable-scenario registry (`playable.ts`). */
export const scenario = lunchScenario;
