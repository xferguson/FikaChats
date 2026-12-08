import { render, screen } from '@testing-library/preact';
import { describe, expect, it } from 'vitest';
import type { RoundResult, Stars } from '../../engine/types';
import { HistoryList } from './HistoryList';

const r = (seed: string, stars: Stars, completedAt: string): RoundResult => ({
  scenarioId: 'a',
  seed,
  taskCompleted: stars > 0,
  errors: [],
  stars,
  completedAt,
});

describe('HistoryList', () => {
  it('shows an empty state', () => {
    render(<HistoryList results={[]} />);
    expect(screen.getByText('Inga rundor ännu')).toBeInTheDocument();
  });

  it('lists recent rounds newest first, limited', () => {
    const results = [
      r('s1', 1, '2026-01-01T00:00:00Z'),
      r('s2', 3, '2026-01-02T00:00:00Z'),
      r('s3', 2, '2026-01-03T00:00:00Z'),
    ];
    render(<HistoryList results={results} limit={2} />);
    const items = screen.getAllByRole('listitem');
    expect(items).toHaveLength(2);
    expect(items[0]).toHaveTextContent('2026-01-03');
    expect(items[0]).toHaveTextContent('2 av 3 stjärnor');
    expect(items[1]).toHaveTextContent('2026-01-02');
  });
});
