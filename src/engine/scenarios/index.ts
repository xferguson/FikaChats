/** Glob registry: every `*.entry.ts` in this folder is a picker entry; nothing else to edit. */
import type { ScenarioEntry } from './types';

const modules = import.meta.glob<{ readonly entry: ScenarioEntry }>('./*.entry.ts', {
  eager: true,
});

export const scenarioEntries: readonly ScenarioEntry[] = Object.values(modules)
  .map((m) => m.entry)
  .sort((a, b) => a.order - b.order);
