import { fireEvent, render, screen } from '@testing-library/preact';
import { describe, expect, it, vi } from 'vitest';
import { EndScreen } from './EndScreen';

describe('EndScreen', () => {
  it('shows Klart!, the seed and retry / new round buttons', () => {
    const onRetry = vi.fn();
    const onNewRound = vi.fn();
    render(
      <EndScreen
        result={{
          scenarioId: 'cafe',
          seed: 'K7Q2',
          taskCompleted: true,
          errors: [],
          stars: 3,
          completedAt: 'x',
        }}
        onRetry={onRetry}
        onNewRound={onNewRound}
      />,
    );
    expect(screen.getByRole('heading', { name: 'Klart!' })).toBeInTheDocument();
    expect(screen.getByText(/K7Q2/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Försök igen' }));
    fireEvent.click(screen.getByRole('button', { name: 'Ny runda' }));
    expect(onRetry).toHaveBeenCalledOnce();
    expect(onNewRound).toHaveBeenCalledOnce();
  });
});
