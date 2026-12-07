import { useEffect, useRef, useState } from 'preact/hooks';

export interface ComposerProps {
  readonly onSubmit: (text: string) => void;
  readonly disabled?: boolean;
}

const LOWER = ['å', 'ä', 'ö'] as const;
const UPPER = ['Å', 'Ä', 'Ö'] as const;

/** Text input with å/ä/ö helper row. Calls onSubmit with non-empty text, then clears. */
export function Composer({ onSubmit, disabled = false }: ComposerProps) {
  const [value, setValue] = useState('');
  const [upper, setUpper] = useState(false);
  const ref = useRef<HTMLTextAreaElement>(null);

  // Set as an attribute: Preact would set the property, which not every DOM reflects.
  useEffect(() => ref.current?.setAttribute('spellcheck', 'false'), []);

  const insert = (ch: string) => {
    const el = ref.current;
    if (!el) return;
    el.focus();
    el.setRangeText(ch, el.selectionStart, el.selectionEnd, 'end');
    setValue(el.value);
  };

  const submit = () => {
    if (disabled || value.trim() === '') return;
    onSubmit(value);
    setValue('');
  };

  // Keep focus (and the soft keyboard) in the textarea when tapping helper buttons.
  const keepFocus = (e: Event) => e.preventDefault();

  return (
    <form
      class="composer"
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      <div class="composer__keys">
        {(upper ? UPPER : LOWER).map((ch) => (
          <button
            key={ch}
            type="button"
            class="composer__key"
            lang="sv"
            disabled={disabled}
            onMouseDown={keepFocus}
            onClick={() => insert(ch)}
          >
            {ch}
          </button>
        ))}
        <button
          type="button"
          class="composer__key composer__shift"
          aria-pressed={upper}
          disabled={disabled}
          onMouseDown={keepFocus}
          onClick={() => setUpper((u) => !u)}
        >
          Versaler
        </button>
      </div>
      <div class="composer__row">
        <textarea
          ref={ref}
          class="composer__input"
          aria-label="Ditt svar"
          lang="sv"
          rows={1}
          autoCapitalize="sentences"
          autoCorrect="off"
          disabled={disabled}
          value={value}
          onInput={(e) => setValue(e.currentTarget.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              submit();
            }
          }}
        />
        <button type="submit" class="composer__send" disabled={disabled}>
          Skicka
        </button>
      </div>
    </form>
  );
}
