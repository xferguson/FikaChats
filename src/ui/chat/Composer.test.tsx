import { fireEvent, render, screen } from '@testing-library/preact';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Composer } from './Composer';

const input = () => screen.getByRole('textbox', { name: 'Ditt svar' }) as HTMLTextAreaElement;

describe('Composer', () => {
  it('has Swedish input attributes', () => {
    render(<Composer onSubmit={vi.fn()} />);
    expect(input()).toHaveAttribute('lang', 'sv');
    expect(input()).toHaveAttribute('autocapitalize', 'sentences');
    expect(input()).toHaveAttribute('autocorrect', 'off');
    expect(input()).toHaveAttribute('spellcheck', 'false');
  });

  it('inserts å/ä/ö at the caret and keeps focus', async () => {
    const user = userEvent.setup();
    render(<Composer onSubmit={vi.fn()} />);
    await user.type(input(), 'kaffe');
    input().setSelectionRange(2, 2);
    await user.click(screen.getByRole('button', { name: 'ä' }));
    expect(input().value).toBe('kaäffe');
    expect(input()).toHaveFocus();
    expect(input().selectionStart).toBe(3);
    await user.click(screen.getByRole('button', { name: 'å' }));
    expect(input().value).toBe('kaäåffe');
    await user.click(screen.getByRole('button', { name: 'ö' }));
    expect(input().value).toBe('kaäåöffe');
  });

  it('replaces a selection when inserting', async () => {
    const user = userEvent.setup();
    render(<Composer onSubmit={vi.fn()} />);
    await user.type(input(), 'abc');
    input().setSelectionRange(0, 3);
    await user.click(screen.getByRole('button', { name: 'ö' }));
    expect(input().value).toBe('ö');
  });

  it('switches to capitals with the shift toggle', async () => {
    const user = userEvent.setup();
    render(<Composer onSubmit={vi.fn()} />);
    const shift = screen.getByRole('button', { name: 'Versaler' });
    expect(shift).toHaveAttribute('aria-pressed', 'false');
    await user.click(shift);
    expect(shift).toHaveAttribute('aria-pressed', 'true');
    await user.click(screen.getByRole('button', { name: 'Å' }));
    expect(input().value).toBe('Å');
    expect(screen.queryByRole('button', { name: 'å' })).not.toBeInTheDocument();
  });

  it('submits with the Skicka button and clears', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<Composer onSubmit={onSubmit} />);
    await user.type(input(), 'En kaffe, tack');
    await user.click(screen.getByRole('button', { name: 'Skicka' }));
    expect(onSubmit).toHaveBeenCalledWith('En kaffe, tack');
    expect(input().value).toBe('');
  });

  it('submits with Enter, but Shift+Enter does not', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<Composer onSubmit={onSubmit} />);
    await user.type(input(), 'Hej{Shift>}{Enter}{/Shift}');
    expect(onSubmit).not.toHaveBeenCalled();
    fireEvent.keyDown(input(), { key: 'Enter' });
    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(input().value).toBe('');
  });

  it('ignores empty and whitespace-only submits', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<Composer onSubmit={onSubmit} />);
    await user.click(screen.getByRole('button', { name: 'Skicka' }));
    await user.type(input(), '   ');
    await user.click(screen.getByRole('button', { name: 'Skicka' }));
    fireEvent.keyDown(input(), { key: 'Enter' });
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('can be disabled', () => {
    render(<Composer onSubmit={vi.fn()} disabled />);
    expect(input()).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Skicka' })).toBeDisabled();
  });
});
