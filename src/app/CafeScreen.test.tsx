import { fireEvent, render, screen } from '@testing-library/preact';
import { describe, expect, it, vi } from 'vitest';
import { loadContent } from '../content/load';
import { cafeScenario } from '../engine/scenarios/cafe';
import { parse } from '../parser/parse';
import { CafeScreen } from './CafeScreen';

const { content } = loadContent();

const say = (text: string) => {
  fireEvent.input(screen.getByLabelText('Ditt svar'), { target: { value: text } });
  fireEvent.click(screen.getByRole('button', { name: /skicka/i }));
};

const setup = (overrides: { parse?: typeof parse; onComplete?: () => void } = {}) =>
  render(
    <CafeScreen
      content={content}
      parse={overrides.parse ?? parse}
      scenario={cafeScenario}
      seed="TEST"
      onComplete={overrides.onComplete ?? vi.fn()}
    />,
  );

describe('CafeScreen', () => {
  it('opens with a barista greeting and the task brief', () => {
    setup();
    expect(screen.getByRole('list', { name: 'Samtal' })).toBeInTheDocument();
    expect(screen.getByText(cafeScenario.goal.briefEn)).toBeInTheDocument();
  });

  it('sends learner input through the injected parser', () => {
    const spy = vi.fn(parse);
    setup({ parse: spy });
    say('Hej');
    expect(spy).toHaveBeenCalledOnce();
  });

  it('answers gibberish with a clarification and keeps going', () => {
    const onComplete = vi.fn();
    setup({ onComplete });
    say('qwxzy');
    expect(screen.getByText('qwxzy')).toBeInTheDocument();
    expect(onComplete).not.toHaveBeenCalled();
    expect(screen.getByLabelText('Ditt svar')).toBeInTheDocument();
  });

  it('shows the menu card with prices on demand', () => {
    setup();
    fireEvent.click(screen.getByRole('button', { name: 'Meny' }));
    expect(screen.getByRole('list', { name: 'Meny' })).toHaveTextContent('30 kr');
  });

  it('completes the round after greet, order and pay', () => {
    const onComplete = vi.fn();
    setup({ onComplete });
    say('Hej');
    say('Jag vill ha en kanelbulle');
    say('Jag betalar med kort');
    expect(onComplete).toHaveBeenCalledOnce();
  });
});
