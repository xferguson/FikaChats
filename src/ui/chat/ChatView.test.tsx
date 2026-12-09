import { fireEvent, render, screen } from '@testing-library/preact';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Turn } from '../../engine/types';
import { ChatView } from './ChatView';

const turns: readonly Turn[] = [
  { speaker: 'barista', text: 'Hej! Vad blir det?', glossEn: 'Hi! What will it be?' },
  { speaker: 'learner', text: 'En kaffe, tack.', glossEn: 'must not show' },
];

afterEach(() => {
  delete (Element.prototype as { scrollIntoView?: unknown }).scrollIntoView;
});

describe('ChatView', () => {
  it('renders an empty state without turns', () => {
    render(<ChatView turns={[]} />);
    expect(screen.getByText(/Inga meddelanden/)).toBeInTheDocument();
  });

  it('renders barista left and learner right', () => {
    render(<ChatView turns={turns} />);
    expect(screen.getByText('Hej! Vad blir det?').closest('[data-speaker]')).toHaveAttribute(
      'data-speaker',
      'barista',
    );
    expect(screen.getByText('En kaffe, tack.').closest('[data-speaker]')).toHaveAttribute(
      'data-speaker',
      'learner',
    );
  });

  it('marks Swedish text with lang="sv"', () => {
    render(<ChatView turns={turns} />);
    expect(screen.getByText('Hej! Vad blir det?')).toHaveAttribute('lang', 'sv');
  });

  it('toggles the gloss when a barista bubble is tapped', () => {
    render(<ChatView turns={turns} />);
    expect(screen.queryByText('Hi! What will it be?')).not.toBeInTheDocument();
    const btn = screen.getByRole('button', { name: /Hej! Vad blir det\?/ });
    expect(btn).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(btn);
    expect(screen.getByText('Hi! What will it be?')).toBeInTheDocument();
    expect(btn).toHaveAttribute('aria-expanded', 'true');
    fireEvent.click(btn);
    expect(screen.queryByText('Hi! What will it be?')).not.toBeInTheDocument();
  });

  it('gives learner bubbles no gloss and no button', () => {
    render(<ChatView turns={turns} />);
    expect(screen.queryByRole('button', { name: /En kaffe/ })).not.toBeInTheDocument();
    expect(screen.queryByText('must not show')).not.toBeInTheDocument();
  });

  it('does not make a barista bubble without gloss a button', () => {
    render(<ChatView turns={[{ speaker: 'barista', text: 'Varsågod.' }]} />);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('scrolls to the newest turn when turns change', () => {
    const spy = vi.fn();
    Element.prototype.scrollIntoView = spy;
    const { rerender } = render(<ChatView turns={turns} />);
    const before = spy.mock.calls.length;
    expect(before).toBeGreaterThan(0);
    rerender(<ChatView turns={[...turns, { speaker: 'barista', text: 'Tack!' }]} />);
    expect(spy.mock.calls.length).toBeGreaterThan(before);
  });

  describe('play buttons', () => {
    afterEach(() => vi.unstubAllGlobals());

    it('adds a play button to barista lines only and speaks the Swedish text', async () => {
      vi.stubGlobal('speechSynthesis', { cancel: vi.fn() });
      const speech = await import('../../speech/speak');
      const spy = vi.spyOn(speech, 'speak').mockReturnValue(true);
      render(<ChatView turns={turns} />);
      const buttons = screen.getAllByRole('button', { name: 'Lyssna' });
      expect(buttons).toHaveLength(1);
      fireEvent.click(buttons[0] as HTMLElement);
      expect(spy).toHaveBeenCalledWith('Hej! Vad blir det?', expect.anything());
      spy.mockRestore();
    });
  });
});
