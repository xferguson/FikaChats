import { fireEvent, render, screen } from '@testing-library/preact';
import { describe, expect, it, vi } from 'vitest';
import type { ScenarioEntry } from '../../engine/scenarios/types';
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
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    expect(onPick).toHaveBeenCalledWith('a');
  });

  it('shows coming-soon scenarios as disabled', () => {
    render(<ScenarioPicker entries={entries} playedCount={0} onPick={vi.fn()} />);
    expect(screen.getByRole('button', { name: /Kommer snart/ })).toBeDisabled();
  });

  it('shows an empty state with no scenarios', () => {
    render(<ScenarioPicker entries={[]} playedCount={0} onPick={vi.fn()} />);
    expect(screen.getByText('Inga scenarier ännu')).toBeInTheDocument();
  });
});
