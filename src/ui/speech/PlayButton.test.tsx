import { fireEvent, render, screen } from '@testing-library/preact';
import { afterEach, describe, expect, it, vi } from 'vitest';
import * as speech from '../../speech/speak';
import { PlayButton } from './PlayButton';
import { PlayButtonsContext } from './PlayButtonsContext';

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const supported = () => vi.stubGlobal('speechSynthesis', { cancel: vi.fn() });

describe('PlayButton', () => {
  it('renders nothing when speechSynthesis is missing', () => {
    vi.stubGlobal('speechSynthesis', undefined);
    render(<PlayButton text="Hej" />);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('speaks the exact text on click', () => {
    supported();
    const spy = vi.spyOn(speech, 'speak').mockReturnValue(true);
    render(<PlayButton text="Hej! Vad blir det?" />);
    fireEvent.click(screen.getByRole('button', { name: 'Lyssna' }));
    expect(spy).toHaveBeenCalledWith('Hej! Vad blir det?', expect.anything());
  });

  it('is hidden when the setting is off', () => {
    supported();
    render(
      <PlayButtonsContext.Provider value={false}>
        <PlayButton text="Hej" />
      </PlayButtonsContext.Provider>,
    );
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('shows a quiet error state when speech fails', () => {
    supported();
    vi.spyOn(speech, 'speak').mockImplementation((_t, cb) => {
      cb?.onError?.();
      return false;
    });
    render(<PlayButton text="Hej" />);
    fireEvent.click(screen.getByRole('button', { name: 'Lyssna' }));
    expect(screen.getByRole('button', { name: 'Lyssna' })).toHaveAttribute('data-error', 'true');
  });

  it('stops speech on unmount while speaking', () => {
    const cancel = vi.fn();
    vi.stubGlobal('speechSynthesis', { cancel });
    vi.spyOn(speech, 'speak').mockReturnValue(true);
    const { unmount } = render(<PlayButton text="Hej" />);
    fireEvent.click(screen.getByRole('button', { name: 'Lyssna' }));
    unmount();
    expect(cancel).toHaveBeenCalled();
  });
});
