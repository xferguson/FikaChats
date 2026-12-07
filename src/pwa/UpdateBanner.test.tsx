import { fireEvent, render, screen } from '@testing-library/preact';
import { describe, expect, it, vi } from 'vitest';
import { UpdateBanner } from './UpdateBanner';

describe('UpdateBanner', () => {
  it('renders nothing when no update is waiting', () => {
    const { container } = render(
      <UpdateBanner needRefresh={false} onUpdate={vi.fn()} onDismiss={vi.fn()} />,
    );
    expect(container).toBeEmptyDOMElement();
  });

  it('announces a new version and updates on click', () => {
    const onUpdate = vi.fn();
    render(<UpdateBanner needRefresh onUpdate={onUpdate} onDismiss={vi.fn()} />);
    expect(screen.getByRole('status')).toHaveTextContent('Ny version finns');
    fireEvent.click(screen.getByRole('button', { name: 'Uppdatera' }));
    expect(onUpdate).toHaveBeenCalledOnce();
  });

  it('can be dismissed', () => {
    const onDismiss = vi.fn();
    render(<UpdateBanner needRefresh onUpdate={vi.fn()} onDismiss={onDismiss} />);
    fireEvent.click(screen.getByRole('button', { name: 'Senare' }));
    expect(onDismiss).toHaveBeenCalledOnce();
  });
});
