import { fireEvent, render, screen } from '@testing-library/preact';
import { describe, expect, it, vi } from 'vitest';
import { SettingsSheet } from './SettingsSheet';

const baseProps = {
  open: true,
  buildLabel: 'v0.1.0 · abc1234 · 2026-12-07',
  onClose: vi.fn(),
  onCheckUpdate: vi.fn(),
  onClearData: vi.fn(),
  confirm: () => true,
};

describe('SettingsSheet', () => {
  it('is not rendered when closed', () => {
    render(<SettingsSheet {...baseProps} open={false} />);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('shows the build label', () => {
    render(<SettingsSheet {...baseProps} />);
    expect(screen.getByRole('dialog', { name: 'Inställningar' })).toHaveTextContent(
      'v0.1.0 · abc1234 · 2026-12-07',
    );
  });

  it('triggers a manual update check', () => {
    const onCheckUpdate = vi.fn();
    render(<SettingsSheet {...baseProps} onCheckUpdate={onCheckUpdate} />);
    fireEvent.click(screen.getByRole('button', { name: 'Sök efter uppdatering' }));
    expect(onCheckUpdate).toHaveBeenCalledOnce();
  });

  it('clears local data only after confirmation', () => {
    const onClearData = vi.fn();
    const { rerender } = render(
      <SettingsSheet {...baseProps} onClearData={onClearData} confirm={() => false} />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Rensa lokal data' }));
    expect(onClearData).not.toHaveBeenCalled();

    rerender(<SettingsSheet {...baseProps} onClearData={onClearData} confirm={() => true} />);
    fireEvent.click(screen.getByRole('button', { name: 'Rensa lokal data' }));
    expect(onClearData).toHaveBeenCalledOnce();
  });

  it('closes', () => {
    const onClose = vi.fn();
    render(<SettingsSheet {...baseProps} onClose={onClose} />);
    fireEvent.click(screen.getByRole('button', { name: 'Stäng' }));
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('offers a Parser-data entry only when a handler is provided', () => {
    const onOpenParserData = vi.fn();
    const { rerender } = render(<SettingsSheet {...baseProps} />);
    expect(screen.queryByRole('button', { name: 'Parser-data' })).not.toBeInTheDocument();
    rerender(<SettingsSheet {...baseProps} onOpenParserData={onOpenParserData} />);
    fireEvent.click(screen.getByRole('button', { name: 'Parser-data' }));
    expect(onOpenParserData).toHaveBeenCalledOnce();
  });

  it('toggles play buttons', () => {
    const onTogglePlayButtons = vi.fn();
    render(
      <SettingsSheet
        {...baseProps}
        showPlayButtons={true}
        onTogglePlayButtons={onTogglePlayButtons}
      />,
    );
    const box = screen.getByRole('checkbox', { name: 'Visa uppspelningsknappar' });
    expect(box).toBeChecked();
    fireEvent.click(box);
    expect(onTogglePlayButtons).toHaveBeenCalledWith(false);
  });
});
