import type { RoundResult } from '../../engine/types';
import './results.css';

export interface ResultsViewProps {
  readonly result: RoundResult;
  readonly onRetry: () => void;
  readonly onNewRound: () => void;
}

/** Errors are shown as `type: word` only: never the learner's sentence, never a position. */
export const ResultsView = ({ result, onRetry, onNewRound }: ResultsViewProps) => (
  <main class="results">
    <h1 lang="sv">Klart!</h1>
    <p lang="sv">{result.taskCompleted ? 'Uppdraget är klart.' : 'Rundan är slut.'}</p>
    <p class="results__stars" role="img" aria-label={`${result.stars} av 3 stjärnor`}>
      {[1, 2, 3].map((n) => (n <= result.stars ? '★' : '☆'))}
    </p>
    {result.errors.length === 0 ? (
      <p lang="sv">Inga fel!</p>
    ) : (
      <ul class="results__errors" aria-label="Fel">
        {result.errors.map((e, i) => (
          <li key={`${e.type}-${e.word}-${i}`}>
            {e.type}: <span lang="sv">{e.word}</span>
          </li>
        ))}
      </ul>
    )}
    <p class="results__seed">Seed: {result.seed}</p>
    <div class="results__actions">
      <button type="button" class="primary-button" onClick={onRetry}>
        Försök igen
      </button>
      <button type="button" class="primary-button" onClick={onNewRound}>
        Ny runda
      </button>
    </div>
  </main>
);
