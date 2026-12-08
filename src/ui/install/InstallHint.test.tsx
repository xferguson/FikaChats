import { fireEvent, render, screen } from '@testing-library/preact';
import { describe, expect, it, vi } from 'vitest';
import { InstallHint } from './InstallHint';

describe('InstallHint', () => {
  it('renders nothing for kind none', () => {
    const { container } = render(
      <InstallHint kind="none" onInstall={vi.fn()} onDismiss={vi.fn()} />,
    );
    expect(container).toBeEmptyDOMElement();
  });
  it('android: Installera button triggers install', () => {
    const onInstall = vi.fn();
    render(<InstallHint kind="android" onInstall={onInstall} onDismiss={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: 'Installera' }));
    expect(onInstall).toHaveBeenCalledOnce();
  });
  it('ios: shows the Share instructions and can be dismissed', () => {
    const onDismiss = vi.fn();
    render(<InstallHint kind="ios" onInstall={vi.fn()} onDismiss={onDismiss} />);
    expect(screen.getByRole('status')).toHaveTextContent(
      'Tryck på Dela → Lägg till på hemskärmen',
    );
    fireEvent.click(screen.getByRole('button', { name: 'Stäng' }));
    expect(onDismiss).toHaveBeenCalledOnce();
  });
});
