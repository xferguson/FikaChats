import { fireEvent, render, screen } from '@testing-library/preact';
import { describe, expect, it, vi } from 'vitest';
import type { ScenarioEntry } from '../../engine/scenarios/types';
import type { RoundResult } from '../../engine/types';
import { ScenarioPicker } from './ScenarioPicker';

const entries: readonly ScenarioEntry[] = [
  { id: 'a', order: 1, status: 'available', titleSv: 'Kafé', blurbEn: 'Order coffee' },
  { id: 'b', order: 2, status: 'soon', titleSv: 'Bank', blurbEn: 'Open an account' },
];

describe('ScenarioPicker', () => {
  it('lists scenarios and starts an available one', () => {
    const onPick = vi.fn();
    render(<ScenarioPicker entries={entries} playedCount={2} onPick={onPick} />);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('FikaChats');
    expect(screen.getByText('Kafé')).toBeInTheDocument();
    expect(screen.getByText(/Spelade rundor: 2/)).toBeInTheDocument();
    fireEvent.click(screen.getAllByRole('button', { name: 'Start' })[0] as HTMLElement);
    expect(onPick).toHaveBeenCalledWith('a');
  });

  it('shows coming-soon scenarios as disabled', () => {
    render(<ScenarioPicker entries={entries} playedCount={0} onPick={vi.fn()} />);
    expect(screen.getByRole('button', { name: /Kommer snart/ })).toBeDisabled();
  });

  it('shows mastery state and best stars on the card', () => {
    const round = (seed: string): RoundResult => ({
      scenarioId: 'a',
      seed,
      taskCompleted: true,
      errors: [],
      stars: 3,
      completedAt: '2026-01-01T00:00:00Z',
    });
    const { unmount } = render(
      <ScenarioPicker
        entries={entries}
        playedCount={2}
        results={[round('1'), round('2')]}
        onPick={vi.fn()}
      />,
    );
    expect(screen.queryByText('Bemästrad')).not.toBeInTheDocument();
    expect(screen.getByText('2 av 3 fullpoängsrundor')).toBeInTheDocument();
    expect(screen.getByText('Bästa: 3 av 3 stjärnor')).toBeInTheDocument();
    unmount();
    render(
      <ScenarioPicker
        entries={entries}
        playedCount={3}
        results={[round('1'), round('2'), round('3')]}
        onPick={vi.fn()}
      />,
    );
    expect(screen.getByText('Bemästrad')).toBeInTheDocument();
  });

  it('shows an empty state with no scenarios', () => {
    render(<ScenarioPicker entries={[]} playedCount={0} onPick={vi.fn()} />);
    expect(screen.getByText('Inga scenarier ännu')).toBeInTheDocument();
  });
});
