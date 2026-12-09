import type { Content } from '../../content/validate';
import type { GoalProblem, RoundResult, RoundState } from '../../engine/types';
import { ModelAnswers } from './ModelAnswers';
import './results.css';

export interface ResultsViewProps {
  readonly result: RoundResult;
  readonly onRetry: () => void;
  readonly onNewRound: () => void;
  /** When present, offers the model answers (layer 3). */
  readonly models?: { readonly state: RoundState; readonly content: Content };
}

/** Swedish explanation per unmet part of the goal (UI copy, not learner content). */
const PROBLEM_TEXT: Record<GoalProblem, string> = {
  'no-payment': 'Du betalade inte.',
  'over-budget': 'Över budget.',
  'missing-category': 'Saknar något som uppdraget krävde.',
};

/** Errors are shown as `type: word` only: never the learner's sentence, never a position. */
export const ResultsView = ({ result, onRetry, onNewRound, models }: ResultsViewProps) => (
  <main class="results">
    <h1 lang="sv">Klart!</h1>
    <p lang="sv">{result.taskCompleted ? 'Uppdraget är klart.' : 'Rundan är slut.'}</p>
    {result.taskCompleted || !result.goalProblems?.length ? null : (
      <ul class="results__goal" aria-label="Uppdraget" lang="sv">
        {result.goalProblems.map((p) => (
          <li key={p}>{PROBLEM_TEXT[p]}</li>
        ))}
      </ul>
    )}
    <p class="results__stars" role="img" aria-label={`${result.stars} av 3 stjärnor`}>
      {[1, 2, 3].map((n) => (n <= result.stars ? '★' : '☆'))}
    </p>
    {result.errors.length === 0 ? (
      <p lang="sv">Inga fel!</p>
    ) : (
      <ul class="results__errors" aria-label="Fel">
        {result.errors.map((e, i) => (
          <li key={`${e.type}-${e.word}-${i}`}>{`${e.type}: ${e.word}`}</li>
        ))}
      </ul>
    )}
    {models ? <ModelAnswers state={models.state} content={models.content} /> : null}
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
