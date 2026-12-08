import { useState } from 'preact/hooks';
import { formatFlagsJson, formatFlagsText, NO_FLAGS_TEXT } from '../../export/format';
import type { FlaggedInput, MissedInput } from '../../storage/types';

export interface ParserDataSheetProps {
  readonly open: boolean;
  readonly flags: readonly FlaggedInput[];
  readonly misses?: readonly MissedInput[];
  readonly onClose: () => void;
  readonly onClear: () => void;
  /** Injected clipboard writer (navigator.clipboard.writeText in App). */
  readonly copy: (text: string) => Promise<void>;
}

export const ParserDataSheet = ({
  open,
  flags,
  misses = [],
  onClose,
  onClear,
  copy,
}: ParserDataSheetProps) => {
  const [status, setStatus] = useState('');
  if (!open) return null;

  const doCopy = (text: string) => {
    copy(text).then(
      () => setStatus('Kopierat!'),
      () => setStatus('Kunde inte kopiera.'),
    );
  };

  return (
    <div class="sheet-backdrop">
      <section class="sheet" role="dialog" aria-modal="true" aria-labelledby="parser-data-title">
        <header class="sheet__header">
          <h2 id="parser-data-title">Parser-data</h2>
          <button type="button" class="button" onClick={onClose}>
            Stäng
          </button>
        </header>
        {flags.length === 0 && misses.length === 0 ? <p>{NO_FLAGS_TEXT}</p> : null}
        {flags.length > 0 ? (
          <ul class="parser-data__list" aria-label="Flaggade inmatningar">
            {flags.map((f, i) => (
              <li key={i}>
                <span lang="sv">{f.text}</span> ({f.scenarioId}/{f.beat}, {f.seed})
              </li>
            ))}
          </ul>
        ) : null}
        {misses.length > 0 ? (
          <ul class="parser-data__list" aria-label="Loggade missar">
            {misses.map((m, i) => (
              <li key={i}>
                <span lang="sv">{m.text}</span> ({m.scenarioId}/{m.beat}, {m.seed})
              </li>
            ))}
          </ul>
        ) : null}
        <div class="sheet__actions">
          <button
            type="button"
            class="button"
            onClick={() => doCopy(formatFlagsJson(flags, misses))}
          >
            Kopiera som JSON
          </button>
          <button
            type="button"
            class="button"
            onClick={() => doCopy(formatFlagsText(flags, misses))}
          >
            Kopiera som text
          </button>
          <button type="button" class="button button--danger" onClick={onClear}>
            Rensa
          </button>
        </div>
        <p role="status">{status}</p>
      </section>
    </div>
  );
};
