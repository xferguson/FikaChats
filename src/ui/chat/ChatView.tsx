import { useEffect, useRef, useState } from 'preact/hooks';
import type { Turn } from '../../engine/types';
import { PlayButton } from '../speech/PlayButton';
import { BaristaAvatar } from './BaristaAvatar';
import './chat.css';

export interface ChatViewProps {
  readonly turns: readonly Turn[];
}

interface BubbleProps {
  readonly turn: Turn;
}

function Bubble({ turn }: BubbleProps) {
  const [showGloss, setShowGloss] = useState(false);
  const text = (
    <span lang={turn.lang ?? 'sv'} class="bubble__text">
      {turn.text}
    </span>
  );
  const glossable = turn.speaker === 'barista' && turn.glossEn !== undefined;
  return (
    <li class={`bubble bubble--${turn.speaker}`} data-speaker={turn.speaker}>
      {turn.speaker === 'barista' ? <BaristaAvatar /> : null}
      {glossable ? (
        <button
          type="button"
          class="bubble__body bubble__button"
          aria-expanded={showGloss}
          onClick={() => setShowGloss((s) => !s)}
        >
          {text}
        </button>
      ) : (
        <div class="bubble__body">{text}</div>
      )}
      {turn.speaker === 'barista' ? <PlayButton text={turn.text} /> : null}
      {glossable && showGloss ? (
        <span class="bubble__gloss" lang="en">
          {turn.glossEn}
        </span>
      ) : null}
    </li>
  );
}

/** Renders the dialogue; barista left, learner right; keeps the newest turn in view. */
export function ChatView({ turns }: ChatViewProps) {
  const endRef = useRef<HTMLLIElement>(null);
  useEffect(() => {
    endRef.current?.scrollIntoView?.({ block: 'end' });
  }, [turns.length]);

  if (turns.length === 0) {
    return <p class="chat chat--empty">Inga meddelanden än.</p>;
  }
  return (
    <ol class="chat" aria-label="Samtal" aria-live="polite">
      {turns.map((turn, i) => (
        <Bubble key={i} turn={turn} />
      ))}
      <li ref={endRef} aria-hidden="true" class="chat__end" />
    </ol>
  );
}
