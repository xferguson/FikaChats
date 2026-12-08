import { fireEvent, render, screen } from '@testing-library/preact';
import { describe, expect, it, vi } from 'vitest';
import { FlagButton } from './FlagButton';

describe('FlagButton', () => {
  it('flags once and then shows a confirmation', () => {
    const onFlag = vi.fn();
    render(<FlagButton onFlag={onFlag} />);
    fireEvent.click(screen.getByRole('button', { name: 'Det var rätt!' }));
    expect(onFlag).toHaveBeenCalledOnce();
    expect(screen.queryByRole('button', { name: 'Det var rätt!' })).not.toBeInTheDocument();
    expect(screen.getByText('Tack, flaggat!')).toBeInTheDocument();
  });
});
