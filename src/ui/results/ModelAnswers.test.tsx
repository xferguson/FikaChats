import { fireEvent, render, screen } from '@testing-library/preact';
import { describe, expect, it } from 'vitest';
import { loadContent } from '../../content/load';
import type { RoundState } from '../../engine/types';
import { ModelAnswers } from './ModelAnswers';

const { content } = loadContent();

const state = (status: RoundState['status']): RoundState => ({
  round: {
    scenarioId: 'cafe',
    seed: 'K7Q2',
    menu: [{ nounId: 'kanelbulle', price: 30, available: true }],
    goal: { briefEn: 'x' },
  },
  beat: status === 'completed' ? 'done' : 'order',
  turns: [],
  order: [{ nounId: 'kanelbulle', quantity: 1 }],
  misses: 0,
  status,
});

describe('ModelAnswers', () => {
  it('is locked until the round is complete', () => {
    render(<ModelAnswers state={state('in-progress')} content={content} />);
    expect(screen.getByRole('button', { name: 'Visa modellsvar' })).toBeDisabled();
    expect(screen.queryByRole('list')).not.toBeInTheDocument();
  });

  it('reveals Swedish model answers with glosses after a completed round', () => {
    render(<ModelAnswers state={state('completed')} content={content} />);
    const button = screen.getByRole('button', { name: 'Visa modellsvar' });
    expect(button).toBeEnabled();
    expect(screen.queryByRole('list')).not.toBeInTheDocument();
    fireEvent.click(button);
    expect(screen.getAllByRole('list').length).toBe(3);
    expect(document.querySelectorAll('[lang="sv"] q, q[lang="sv"]').length).toBeGreaterThanOrEqual(
      6,
    );
    expect(screen.queryByText(/\{item\}/)).not.toBeInTheDocument();
  });

  it('shows an empty state when there are no models', () => {
    render(<ModelAnswers state={state('completed')} content={{ ...content, models: [] }} />);
    fireEvent.click(screen.getByRole('button', { name: 'Visa modellsvar' }));
    expect(screen.getByText('Inga modellsvar finns ännu.')).toBeInTheDocument();
  });
});
