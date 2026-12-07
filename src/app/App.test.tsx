import { fireEvent, render, screen } from '@testing-library/preact';
import { describe, expect, it, vi } from 'vitest';
import type { AppUpdate } from '../pwa/useAppUpdate';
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
  it('shows the app name and coming-soon message', () => {
    render(<App useUpdate={fakeUpdate()} />);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('FikaChats');
    expect(screen.getByText(/kommer snart/i)).toBeInTheDocument();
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
});
