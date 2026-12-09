/**
 * Glob registry of playable scenarios: every scenario module in this folder that exports
 * `scenario` is discoverable by id, so the shell has no per-scenario wiring.
 */
import type { Scenario } from '../types';

const modules = import.meta.glob<{ readonly scenario?: Scenario }>(
  ['./*.ts', '!./*.test.ts', '!./*.entry.ts', '!./index.ts', '!./playable.ts', '!./types.ts'],
  { eager: true },
);

const byId: ReadonlyMap<string, Scenario> = new Map(
  Object.values(modules).flatMap((m) => (m.scenario ? [[m.scenario.id, m.scenario] as const] : [])),
);

/** The playable scenario with this id, or undefined (e.g. a "soon" entry). */
export const playableScenario = (id: string): Scenario | undefined => byId.get(id);
