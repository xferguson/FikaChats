import type { Scenario } from '../types';

/** Picker metadata for one scenario type. One `*.entry.ts` file per scenario. */
export interface ScenarioEntry {
  readonly id: string;
  readonly order: number;
  readonly status: 'available' | 'soon';
  readonly titleSv: string;
  readonly blurbEn: string;
  /** The playable scenario for an `available` entry (the café predates this field). */
  readonly scenario?: Scenario;
}
