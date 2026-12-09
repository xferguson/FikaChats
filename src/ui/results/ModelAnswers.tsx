import { useState } from 'preact/hooks';
import type { Content } from '../../content/validate';
import type { RoundState } from '../../engine/types';
import { renderModels } from '../../grading/models';
import { PlayButton } from '../speech/PlayButton';

export interface ModelAnswersProps {
  readonly state: RoundState;
  readonly content: Content;
}

const BEAT_LABELS: Readonly<Record<string, string>> = {
  greet: 'Hälsa',
  order: 'Beställ',
  pay: 'Betala',
};

/** Layer 3: native-style phrasings, locked until the round is complete. */
export const ModelAnswers = ({ state, content }: ModelAnswersProps) => {
  const [open, setOpen] = useState(false);
  const unlocked = state.status === 'completed';
  const beats = open && unlocked ? renderModels(state, content) : [];

  return (
    <section class="model-answers" aria-label="Modellsvar">
      <button
        type="button"
        class="primary-button"
        disabled={!unlocked}
        aria-expanded={open && unlocked}
        onClick={() => setOpen((o) => !o)}
      >
        Visa modellsvar
      </button>
      {!unlocked ? (
        <p lang="sv" class="model-answers__hint">
          Modellsvar visas när rundan är klar.
        </p>
      ) : null}
      {open && unlocked && beats.length === 0 ? <p lang="sv">Inga modellsvar finns ännu.</p> : null}
      {beats.map((b) => (
        <div key={b.beat} class="model-answers__beat">
          <h2 lang="sv">{BEAT_LABELS[b.beat] ?? b.beat}</h2>
          <ul>
            {b.answers.map((a) => (
              <li key={a.sv}>
                <q lang="sv">{a.sv}</q> <span class="model-answers__gloss">{a.glossEn}</span>
                <PlayButton text={a.sv} />
              </li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  );
};
