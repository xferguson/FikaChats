/** Glob registry (playable first, then coming-soon; `order` then id break ties): every `*.entry.ts` in this folder is a picker entry; nothing else to edit. */
import type { Scenario } from '../types';
import { cafeScenario } from './cafe';
import type { ScenarioEntry } from './types';

const modules = import.meta.glob<{ readonly entry: ScenarioEntry }>('./*.entry.ts', {
  eager: true,
});

export const scenarioEntries: readonly ScenarioEntry[] = Object.values(modules)
  .map((m) => m.entry)
  .sort(
    (a, b) =>
      Number(a.status !== 'available') - Number(b.status !== 'available') ||
      a.order - b.order ||
      a.id.localeCompare(b.id),
  );

/**
 * The playable scenario behind a picker entry, or undefined if there is none. Entries that carry
 * no `scenario` (the café, which predates the field) fall back to the café.
 */
export const scenarioFor = (id: string): Scenario | undefined =>
  scenarioEntries.find((e) => e.id === id)?.scenario ??
  (id === cafeScenario.id ? cafeScenario : undefined);
