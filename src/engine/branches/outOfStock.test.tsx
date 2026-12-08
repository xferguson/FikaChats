import { fireEvent, render, screen } from '@testing-library/preact';
import { describe, expect, it } from 'vitest';
import { CafeScreen } from '../../app/CafeScreen';
import { loadContent } from '../../content/load';
import type { Content } from '../../content/validate';
import { parse } from '../../parser/parse';
import { rngFromSeed } from '../rng';
import { startRound, step } from '../round';
import { cafeScenario } from '../scenarios/cafe';

const loaded = loadContent().content;
/** Real content plus a verified out-of-stock line (the shipped one awaits review). */
const content: Content = {
  ...loaded,
  lines: [
    ...loaded.lines,
    {
      id: 'oos-test',
      scenario: 'cafe',
      beat: 'out-of-stock',
      sv: 'Tyvärr, {item} är slut.',
      glossEn: 'Sorry, the {item} is sold out.',
      source: 'test fixture',
      confidence: 'verified',
    },
  ],
};

const afterOrder = (seed: string) =>
  step(
    step(startRound(cafeScenario, rngFromSeed(seed), content), 'Hej', { parse, content }),
    'Jag vill ha en kanelbulle',
    { parse, content },
  );

const seed = Array.from({ length: 200 }, (_, i) => `S${i}`).find((s) =>
  afterOrder(s).round.menu.some((m) => !m.available),
);

describe('out of stock in the café screen', () => {
  it('is reachable with a fixed seed', () => {
    expect(seed).toBeDefined();
  });

  it('announces the sold-out item with its definite plural and lets the learner choose again', () => {
    render(
      <CafeScreen
        content={content}
        parse={parse}
        scenario={cafeScenario}
        seed={seed ?? ''}
        onComplete={() => undefined}
      />,
    );
    const say = (text: string) => {
      fireEvent.input(screen.getByLabelText('Ditt svar'), { target: { value: text } });
      fireEvent.click(screen.getByRole('button', { name: /skicka/i }));
    };
    say('Hej');
    say('Jag vill ha en kanelbulle');
    expect(screen.getByText('Tyvärr, kanelbullarna är slut.')).toBeInTheDocument();
    say('Jag vill ha en kaka');
    expect(screen.getByText('Jag vill ha en kaka')).toBeInTheDocument();
  });
});
