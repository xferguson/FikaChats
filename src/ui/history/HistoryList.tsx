import type { RoundResult } from '../../engine/types';

export interface HistoryListProps {
  readonly results: readonly RoundResult[];
  readonly limit?: number;
}

const DEFAULT_LIMIT = 5;

/** Recent rounds, newest first. ISO timestamps sort lexicographically. */
export const HistoryList = ({ results, limit = DEFAULT_LIMIT }: HistoryListProps) => {
  if (results.length === 0) return <p lang="sv">Inga rundor ännu</p>;
  const recent = [...results]
    .sort((a, b) => b.completedAt.localeCompare(a.completedAt))
    .slice(0, limit);
  return (
    <ul class="history__list">
      {recent.map((r) => (
        <li key={`${r.seed}-${r.completedAt}`} lang="sv">
          {r.completedAt.slice(0, 10)}: {r.stars} av 3 stjärnor
        </li>
      ))}
    </ul>
  );
};
