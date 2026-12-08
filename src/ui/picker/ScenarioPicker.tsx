import type { ScenarioEntry } from '../../engine/scenarios/types';

export interface ScenarioPickerProps {
  readonly entries: readonly ScenarioEntry[];
  readonly playedCount: number;
  readonly onPick: (id: string) => void;
}

export const ScenarioPicker = ({ entries, playedCount, onPick }: ScenarioPickerProps) => (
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
  </main>
);
