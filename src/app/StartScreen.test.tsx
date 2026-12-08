import { fireEvent, render, screen } from '@testing-library/preact';
import { describe, expect, it, vi } from 'vitest';
import { StartScreen } from './StartScreen';

describe('StartScreen', () => {
  it('offers to start and shows the played count', () => {
    const onStart = vi.fn();
    render(<StartScreen playedCount={3} onStart={onStart} />);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('FikaChats');
    expect(screen.getByText('Beställ på ett kafé')).toBeInTheDocument();
    expect(screen.getByText(/Spelade rundor: 3/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    expect(onStart).toHaveBeenCalledOnce();
  });
});
