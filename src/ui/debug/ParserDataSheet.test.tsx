import { fireEvent, render, screen, waitFor } from '@testing-library/preact';
import { describe, expect, it, vi } from 'vitest';
import type { FlaggedInput } from '../../storage/types';
import { ParserDataSheet } from './ParserDataSheet';

const flag: FlaggedInput = {
  text: 'jag vill ha kaffe',
  scenarioId: 'cafe',
  beat: 'order',
  seed: 's1',
  flaggedAt: '2026-12-08T10:00:00.000Z',
};

const props = (over = {}) => ({
  open: true,
  flags: [flag],
  onClose: vi.fn(),
  onClear: vi.fn(),
  copy: vi.fn<(text: string) => Promise<void>>(async () => {}),
  ...over,
});

describe('ParserDataSheet', () => {
  it('renders nothing when closed', () => {
    render(<ParserDataSheet {...props({ open: false })} />);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('lists flagged inputs', () => {
    render(<ParserDataSheet {...props()} />);
    expect(screen.getByRole('dialog', { name: 'Parser-data' })).toHaveTextContent(
      'jag vill ha kaffe',
    );
  });

  it('shows an empty state', () => {
    render(<ParserDataSheet {...props({ flags: [] })} />);
    expect(screen.getByText('Inga flaggade inmatningar.')).toBeInTheDocument();
  });

  it('copies as JSON and as text', async () => {
    const copy = vi.fn<(text: string) => Promise<void>>(async () => {});
    render(<ParserDataSheet {...props({ copy })} />);
    fireEvent.click(screen.getByRole('button', { name: 'Kopiera som JSON' }));
    await waitFor(() => expect(copy).toHaveBeenCalledOnce());
    expect(copy.mock.calls[0]?.[0]).toContain('"flaggedInputs"');
    fireEvent.click(screen.getByRole('button', { name: 'Kopiera som text' }));
    await waitFor(() => expect(copy).toHaveBeenCalledTimes(2));
    expect(copy.mock.calls[1]?.[0]).toContain('jag vill ha kaffe');
  });

  it('clears via the Rensa button', () => {
    const onClear = vi.fn();
    render(<ParserDataSheet {...props({ onClear })} />);
    fireEvent.click(screen.getByRole('button', { name: 'Rensa' }));
    expect(onClear).toHaveBeenCalledOnce();
  });
});
