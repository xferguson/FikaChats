import { fireEvent, render, screen, within } from '@testing-library/preact';
import { describe, expect, it, vi } from 'vitest';
import { App } from './App';

const update = {
  needRefresh: false,
  offlineReady: false,
  update: vi.fn(),
  dismiss: vi.fn(),
  checkForUpdate: vi.fn(),
};

describe('App lunch routing (T9.4)', () => {
  it('starts the lunch scenario from its picker card and saves a lunch result', () => {
    const saveResult = vi.fn(() => ({ ok: true as const }));
    const store = { loadResults: () => [], saveResult, loadFlags: () => [], saveFlag: vi.fn() };
    render(<App useUpdate={() => update} store={store} newSeed={() => 'PJ'} />);
    const card = screen.getByRole('heading', { name: 'Lunchrestaurang' }).closest('li');
    fireEvent.click(within(card as HTMLElement).getByRole('button', { name: 'Start' }));
    for (const line of ['Hej', 'Jag vill ha en rätt och en kaffe', 'Jag betalar med kort']) {
      fireEvent.input(screen.getByLabelText('Ditt svar'), { target: { value: line } });
      fireEvent.click(screen.getByRole('button', { name: /skicka/i }));
    }
    expect(screen.getByRole('heading', { name: 'Klart!' })).toBeInTheDocument();
    expect(saveResult).toHaveBeenCalledWith(expect.objectContaining({ scenarioId: 'lunch' }));
  });
});
