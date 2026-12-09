import { bakeryScenario } from './bakery';
import type { ScenarioEntry } from './types';

export const entry: ScenarioEntry = {
  id: 'bakery',
  order: 4,
  status: 'available',
  titleSv: 'Bageri',
  blurbEn: 'Buy bread and pastries.',
  scenario: bakeryScenario,
};
