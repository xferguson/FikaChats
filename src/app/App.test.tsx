import { fireEvent, render, screen } from '@testing-library/preact';
import { describe, expect, it, vi } from 'vitest';
import type { AppUpdate } from '../pwa/useAppUpdate';
import { loadContent } from '../content/load';
import { App } from './App';

const fakeUpdate = (overrides: Partial<AppUpdate> = {}): (() => AppUpdate) => {
  const value: AppUpdate = {
    needRefresh: false,
    offlineReady: false,
    update: vi.fn(),
    dismiss: vi.fn(),
    checkForUpdate: vi.fn(),
    ...overrides,
  };
  return () => value;
};

describe('App (splash)', () => {
  it('shows the start screen with the app name', () => {
    render(<App useUpdate={fakeUpdate()} />);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('FikaChats');
    expect(screen.getAllByRole('button', { name: 'Start' })[0] as HTMLElement).toBeInTheDocument();
  });

  it('shows an error state when content fails validation', () => {
    const bad = {
      content: loadContent().content,
      errors: [{ path: 'x', message: 'bad' }],
      uncertain: [],
    };
    render(<App useUpdate={fakeUpdate()} loadContent={() => bad} />);
    expect(screen.getByRole('alert')).toBeInTheDocument();
  });

  it('plays a round and saves the result', () => {
    const saveResult = vi.fn(() => ({ ok: true as const }));
    const store = { loadResults: () => [], saveResult, loadFlags: () => [], saveFlag: vi.fn() };
    // Fixed seed: random clarifying branches would otherwise change the path.
    render(<App useUpdate={fakeUpdate()} store={store} newSeed={() => 'PJ'} />);
    fireEvent.click(screen.getAllByRole('button', { name: 'Start' })[0] as HTMLElement);
    for (const line of ['Hej', 'Jag vill ha en kanelbulle', 'Jag betalar med kort']) {
      fireEvent.input(screen.getByLabelText('Ditt svar'), { target: { value: line } });
      fireEvent.click(screen.getByRole('button', { name: /skicka/i }));
    }
    expect(screen.getByRole('heading', { name: 'Klart!' })).toBeInTheDocument();
    expect(saveResult).toHaveBeenCalledOnce();
  });

  it('shows the build info in the footer', () => {
    render(<App useUpdate={fakeUpdate()} />);
    expect(screen.getByRole('contentinfo')).toHaveTextContent('v0.0.0-test · testsha');
  });

  it('shows the update banner when a new version is waiting', () => {
    const update = vi.fn();
    render(<App useUpdate={fakeUpdate({ needRefresh: true, update })} />);
    fireEvent.click(screen.getByRole('button', { name: 'Uppdatera' }));
    expect(update).toHaveBeenCalledOnce();
  });

  it('opens settings and runs a manual update check', () => {
    const checkForUpdate = vi.fn();
    render(<App useUpdate={fakeUpdate({ checkForUpdate })} />);
    fireEvent.click(screen.getByRole('button', { name: 'Inställningar' }));
    fireEvent.click(screen.getByRole('button', { name: 'Sök efter uppdatering' }));
    expect(checkForUpdate).toHaveBeenCalledOnce();
  });

  it('flags a rejected input and lists it under Parser-data', () => {
    const flags: unknown[] = [];
    const store = {
      loadResults: () => [],
      saveResult: vi.fn(),
      loadFlags: () => flags as never,
      saveFlag: (f: unknown) => {
        flags.push(f);
        return { ok: true as const };
      },
    };
    render(<App useUpdate={fakeUpdate()} store={store} newSeed={() => 'SEED'} now={() => 'T'} />);
    fireEvent.click(screen.getAllByRole('button', { name: 'Start' })[0] as HTMLElement);
    fireEvent.input(screen.getByLabelText('Ditt svar'), { target: { value: 'qwxzy' } });
    fireEvent.click(screen.getByRole('button', { name: /skicka/i }));
    fireEvent.click(screen.getByRole('button', { name: 'Det var rätt!' }));
    expect(flags).toEqual([
      { text: 'qwxzy', scenarioId: 'cafe', beat: 'greet', seed: 'SEED', flaggedAt: 'T' },
    ]);
    fireEvent.click(screen.getByRole('button', { name: 'Inställningar' }));
    fireEvent.click(screen.getByRole('button', { name: 'Parser-data' }));
    expect(screen.getByRole('dialog', { name: 'Parser-data' })).toHaveTextContent('qwxzy');
  });
});
