import { useState } from 'preact/hooks';

export interface FlagButtonProps {
  readonly onFlag: () => void;
}

/** Shown after a "Förlåt?" reply: lets the learner say their input was valid Swedish. */
export const FlagButton = ({ onFlag }: FlagButtonProps) => {
  const [flagged, setFlagged] = useState(false);
  if (flagged) return <p class="flag-thanks">Tack, flaggat!</p>;
  return (
    <button
      type="button"
      class="button flag-button"
      lang="sv"
      onClick={() => {
        setFlagged(true);
        onFlag();
      }}
    >
      Det var rätt!
    </button>
  );
};
