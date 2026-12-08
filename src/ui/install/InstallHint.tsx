import type { InstallHintKind } from '../../pwa/install';

export interface InstallHintProps {
  readonly kind: InstallHintKind;
  readonly onInstall: () => void;
  readonly onDismiss: () => void;
}

export const InstallHint = ({ kind, onInstall, onDismiss }: InstallHintProps) => {
  if (kind === 'none') return null;
  return (
    <div class="install-hint" role="status" aria-live="polite">
      {kind === 'android' ? (
        <>
          <span lang="sv">Installera appen</span>
          <div class="install-hint__actions">
            <button type="button" class="button button--primary" onClick={onInstall}>
              Installera
            </button>
            <button type="button" class="button" onClick={onDismiss}>
              Stäng
            </button>
          </div>
        </>
      ) : (
        <>
          <span lang="sv">Tryck på Dela → Lägg till på hemskärmen</span>
          <div class="install-hint__actions">
            <button type="button" class="button" onClick={onDismiss}>
              Stäng
            </button>
          </div>
        </>
      )}
    </div>
  );
};
