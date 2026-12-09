import { fireEvent, render, screen } from '@testing-library/preact';
import { describe, expect, it, vi } from 'vitest';
import type { RoundResult } from '../../engine/types';
import { ResultsView } from './ResultsView';

const result: RoundResult = {
  scenarioId: 'cafe',
  seed: 'K7Q2',
  taskCompleted: true,
  errors: [
    { type: 'gender', word: 'en' },
    { type: 'number', word: 'bulle' },
  ],
  stars: 2,
  completedAt: '2026-01-01T00:00:00.000Z',
};

describe('ResultsView', () => {
  it('lists errors as type: word, with stars, seed and both actions', () => {
    const onRetry = vi.fn();
    const onNew = vi.fn();
    render(<ResultsView result={result} onRetry={onRetry} onNewRound={onNew} />);
    expect(screen.getByRole('heading', { name: 'Klart!' })).toBeInTheDocument();
    expect(screen.getByText('Uppdraget är klart.')).toBeInTheDocument();
    expect(screen.getByText('gender: en')).toBeInTheDocument();
    expect(screen.getByText('number: bulle')).toBeInTheDocument();
    expect(screen.getByLabelText('2 av 3 stjärnor')).toBeInTheDocument();
    expect(screen.getByText(/K7Q2/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Försök igen' }));
    fireEvent.click(screen.getByRole('button', { name: 'Ny runda' }));
    expect(onRetry).toHaveBeenCalledOnce();
    expect(onNew).toHaveBeenCalledOnce();
  });

  it('shows a no-errors message and the incomplete line', () => {
    render(
      <ResultsView
        result={{ ...result, taskCompleted: false, errors: [], stars: 0 }}
        onRetry={() => {}}
        onNewRound={() => {}}
      />,
    );
    expect(screen.getByText('Rundan är slut.')).toBeInTheDocument();
    expect(screen.getByText('Inga fel!')).toBeInTheDocument();
  });

  it('lists only type and word per error, never a sentence', () => {
    const { container } = render(
      <ResultsView result={result} onRetry={() => {}} onNewRound={() => {}} />,
    );
    expect(container.querySelectorAll('li')).toHaveLength(2);
  });

  it('shows the unmet part of the goal when the task failed', () => {
    render(
      <ResultsView
        result={{
          ...result,
          taskCompleted: false,
          goalProblems: ['over-budget', 'missing-category'],
        }}
        onRetry={() => {}}
        onNewRound={() => {}}
      />,
    );
    expect(screen.getByText(/Över budget/)).toBeInTheDocument();
    expect(screen.getByText(/Saknar/)).toBeInTheDocument();
  });

  it('shows no goal problems when the task succeeded', () => {
    render(
      <ResultsView
        result={{ ...result, goalProblems: [] }}
        onRetry={() => {}}
        onNewRound={() => {}}
      />,
    );
    expect(screen.queryByText(/Över budget/)).toBeNull();
  });
});
