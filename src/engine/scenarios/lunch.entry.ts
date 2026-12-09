import { lunchScenario } from './lunch';
import type { ScenarioEntry } from './types';

export const entry: ScenarioEntry = {
  id: 'lunch',
  order: 3,
  status: 'available',
  titleSv: 'Lunchrestaurang',
  blurbEn: 'Order the dish of the day with a drink and pay.',
  scenario: lunchScenario,
};
