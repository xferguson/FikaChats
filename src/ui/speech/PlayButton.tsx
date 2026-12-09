import { useContext, useEffect, useRef, useState } from 'preact/hooks';
import { speak, speechSupported, stopSpeaking } from '../../speech/speak';
import { PlayButtonsContext } from './PlayButtonsContext';
import './speech.css';

export interface PlayButtonProps {
  /** The exact Swedish text to speak. */
  readonly text: string;
}

/** Small "listen" button; renders nothing when disabled in settings or unsupported. */
export function PlayButton({ text }: PlayButtonProps) {
  const enabled = useContext(PlayButtonsContext);
  const [error, setError] = useState(false);
  const speakingRef = useRef(false);

  useEffect(
    () => () => {
      if (speakingRef.current) stopSpeaking();
    },
    [],
  );

  if (!enabled || !speechSupported()) return null;

  const onClick = () => {
    setError(false);
    speakingRef.current = true;
    const started = speak(text, {
      onEnd: () => {
        speakingRef.current = false;
      },
      onError: () => {
        speakingRef.current = false;
        setError(true);
      },
    });
    if (!started) speakingRef.current = false;
  };

  return (
    <button
      type="button"
      class="play-button"
      aria-label="Lyssna"
      data-error={error ? 'true' : undefined}
      onClick={onClick}
    >
      <span aria-hidden="true">{error ? '🔇' : '🔊'}</span>
    </button>
  );
}
