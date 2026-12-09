export interface SettingsSheetProps {
  readonly open: boolean;
  readonly buildLabel: string;
  readonly onClose: () => void;
  readonly onCheckUpdate: () => void;
  readonly onClearData: () => void;
  /** When provided, shows the "Parser-data" entry. */
  readonly onOpenParserData?: () => void;
  /** When provided, shows the "Visa uppspelningsknappar" toggle. */
  readonly showPlayButtons?: boolean;
  readonly onTogglePlayButtons?: (show: boolean) => void;
  /** Injected so the component stays testable (defaults to window.confirm in App). */
  readonly confirm: (message: string) => boolean;
}

export const SettingsSheet = ({
  open,
  buildLabel,
  onClose,
  onCheckUpdate,
  onClearData,
  onOpenParserData,
  showPlayButtons = true,
  onTogglePlayButtons,
  confirm,
}: SettingsSheetProps) => {
  if (!open) return null;

  const clearData = () => {
    if (confirm('Rensa all lokal data? Dina resultat raderas.')) onClearData();
  };

  return (
    <div class="sheet-backdrop">
      <section class="sheet" role="dialog" aria-modal="true" aria-labelledby="settings-title">
        <header class="sheet__header">
          <h2 id="settings-title">Inställningar</h2>
          <button type="button" class="button" onClick={onClose}>
            Stäng
          </button>
        </header>
        <dl class="sheet__info">
          <dt>Version</dt>
          <dd>{buildLabel}</dd>
        </dl>
        {onTogglePlayButtons ? (
          <label class="sheet__toggle">
            <input
              type="checkbox"
              checked={showPlayButtons}
              onChange={(e) => onTogglePlayButtons((e.currentTarget as HTMLInputElement).checked)}
            />{' '}
            Visa uppspelningsknappar
          </label>
        ) : null}
        <div class="sheet__actions">
          <button type="button" class="button" onClick={onCheckUpdate}>
            Sök efter uppdatering
          </button>
          {onOpenParserData ? (
            <button type="button" class="button" onClick={onOpenParserData}>
              Parser-data
            </button>
          ) : null}
          <button type="button" class="button button--danger" onClick={clearData}>
            Rensa lokal data
          </button>
        </div>
      </section>
    </div>
  );
};
