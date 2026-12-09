import type { ScenarioBeat } from '../types';
import type { ScenarioEntry } from './types';

/** The café dialogue flow: greet, order, pay. */
export const cafeBeats: readonly ScenarioBeat[] = [
  { beat: 'greet', intent: 'greet' },
  { beat: 'order', intent: 'order', line: 'order-prompt' },
  { beat: 'pay', intent: 'pay', line: 'pay-prompt' },
];

export const entry: ScenarioEntry = {
  id: 'cafe',
  order: 1,
  status: 'available',
  titleSv: 'Kafé',
  blurbEn: 'Order something to eat and pay.',
};
