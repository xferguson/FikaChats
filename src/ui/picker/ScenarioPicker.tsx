import type { ScenarioEntry } from '../../engine/scenarios/types';
import type { RoundResult } from '../../engine/types';
import { MASTERY_DISTINCT_SEEDS, mastery } from '../../grading/mastery';
import { HistoryList } from '../history/HistoryList';

export interface ScenarioPickerProps {
  readonly entries: readonly ScenarioEntry[];
  readonly playedCount: number;
  readonly results?: readonly RoundResult[];
  readonly onPick: (id: string) => void;
}

const ScenarioMastery = ({
  results,
  scenarioId,
}: {
  readonly results: readonly RoundResult[];
  readonly scenarioId: string;
}) => {
  const m = mastery(results, scenarioId);
  if (m.played === 0) return null;
  return (
    <div class="picker__mastery" lang="sv">
      {m.mastered ? (
        <strong>Bemästrad</strong>
      ) : (
        <span>
          {m.threeStarSeeds} av {MASTERY_DISTINCT_SEEDS} fullpoängsrundor
        </span>
      )}
      <span>Bästa: {m.bestStars} av 3 stjärnor</span>
    </div>
  );
};

export const ScenarioPicker = ({
  entries,
  playedCount,
  results = [],
  onPick,
}: ScenarioPickerProps) => (
  <main class="splash picker">
    <img class="splash__icon" src={`${import.meta.env.BASE_URL}icons/icon-192.png`} alt="" />
    <h1>FikaChats</h1>
    {entries.length === 0 ? (
      <p lang="sv">Inga scenarier ännu</p>
    ) : (
      <ul class="picker__list">
        {entries.map((e) => (
          <li key={e.id} class="picker__card">
            <h2 lang="sv">{e.titleSv}</h2>
            <p>{e.blurbEn}</p>
            {e.status === 'available' && <ScenarioMastery results={results} scenarioId={e.id} />}
            {e.status === 'available' ? (
              <button type="button" class="primary-button" onClick={() => onPick(e.id)}>
                Start
              </button>
            ) : (
              <button type="button" class="primary-button" disabled lang="sv">
                Kommer snart
              </button>
            )}
          </li>
        ))}
      </ul>
    )}
    <p class="splash__en" lang="sv">
      Spelade rundor: {playedCount}
    </p>
    {results.length > 0 && (
      <section class="history" aria-label="Senaste rundor">
        <HistoryList results={results} />
      </section>
    )}
  </main>
);
