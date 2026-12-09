import type { ScenarioBeat } from '../types';
import type { ScenarioEntry } from './types';

/** The lunch dialogue flow: greet, order, pay (same shape as the café). */
export const lunchBeats: readonly ScenarioBeat[] = [
  { beat: 'greet', intent: 'greet' },
  { beat: 'order', intent: 'order', line: 'order-prompt' },
  { beat: 'pay', intent: 'pay', line: 'pay-prompt' },
];

export const entry: ScenarioEntry = {
  id: 'lunch',
  order: 3,
  status: 'available',
  titleSv: 'Lunchrestaurang',
  blurbEn: 'Order the dish of the day with a drink and pay.',
};
