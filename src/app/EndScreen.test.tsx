import { fireEvent, render, screen } from '@testing-library/preact';
import { describe, expect, it, vi } from 'vitest';
import { EndScreen } from './EndScreen';

describe('EndScreen', () => {
  it('shows Klart!, the seed and a play-again button', () => {
    const onAgain = vi.fn();
    render(<EndScreen taskCompleted seed="K7Q2" onAgain={onAgain} />);
    expect(screen.getByRole('heading', { name: 'Klart!' })).toBeInTheDocument();
    expect(screen.getByText(/K7Q2/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Spela igen' }));
    expect(onAgain).toHaveBeenCalledOnce();
  });
});
