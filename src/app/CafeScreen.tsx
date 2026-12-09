import { useState } from 'preact/hooks';
import type { Content } from '../content/validate';
import { rngFromSeed } from '../engine/rng';
import { type Scenario, startRound, step } from '../engine/round';
import type { Twists } from '../engine/branches/branches';
import type { RoundState } from '../engine/types';
import type { MissedInput } from '../storage/types';
import type { Parse } from '../parser/types';
import { ChatView, Composer, TaskBrief } from '../ui/chat';
import { CupArt } from './CupArt';
import { FlagButton } from '../ui/debug/FlagButton';

export interface CafeScreenProps {
  readonly content: Content;
  readonly parse: Parse;
  readonly scenario: Scenario;
  readonly seed: string;
  /** Twist control (`?twists=`); undefined keeps random twists. */
  readonly twists?: Twists | undefined;
  /** Called once with the final state when the round completes. */
  readonly onComplete: (state: RoundState) => void;
  /** Called when the learner flags a "Förlåt?" reply as wrongly rejecting valid Swedish. */
  readonly onFlag?: (input: { readonly text: string; readonly beat: string }) => void;
  /** Called for every misunderstood input (logged for parser coverage work). */
  readonly onMiss?: (miss: Omit<MissedInput, 'missedAt'>) => void;
}

export const CafeScreen = ({
  content,
  parse,
  scenario,
  seed,
  twists,
  onComplete,
  onFlag,
  onMiss,
}: CafeScreenProps) => {
  const [state, setState] = useState<RoundState>(() =>
    startRound(scenario, rngFromSeed(seed), content),
  );
  const [menuOpen, setMenuOpen] = useState(false);

  const lemma = (nounId: string): string =>
    content.nouns.find((n) => n.id === nounId)?.lemma ?? nounId;

  const submit = (text: string) => {
    const next = step(state, text, { parse, content, twists });
    setState(next);
    if (next.misses > state.misses) {
      onMiss?.({ text: text.trim(), scenarioId: state.round.scenarioId, beat: state.beat, seed });
    }
    if (next.status === 'completed') onComplete(next);
  };

  // A miss means the last step rejected the learner's input (the barista replies "Förlåt?").
  const lastLearner = [...state.turns].reverse().find((t) => t.speaker === 'learner');
  const flaggable = onFlag !== undefined && state.misses > 0 ? lastLearner?.text : undefined;

  return (
    <main class="cafe">
      <TaskBrief briefEn={state.round.goal.briefEn} />
      <button
        type="button"
        class="menu-toggle"
        aria-expanded={menuOpen}
        onClick={() => setMenuOpen((o) => !o)}
      >
        Meny
      </button>
      {menuOpen ? (
        <ul class="menu-card" aria-label="Meny" lang="sv">
          {state.round.menu
            .filter((m) => m.available)
            .map((m) => (
              <li key={m.nounId} class="menu-tile">
                <span class="menu-tile__art" aria-hidden="true">
                  <CupArt />
                </span>
                {lemma(m.nounId)} <span class="menu-tile__price">{m.price} kr</span>
              </li>
            ))}
        </ul>
      ) : null}
      <ChatView turns={state.turns} />
      {flaggable !== undefined ? (
        <FlagButton
          key={state.turns.length}
          onFlag={() => onFlag?.({ text: flaggable, beat: state.beat })}
        />
      ) : null}
      <Composer onSubmit={submit} disabled={state.status === 'completed'} />
    </main>
  );
};
