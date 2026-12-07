export interface UpdateBannerProps {
  readonly needRefresh: boolean;
  readonly onUpdate: () => void;
  readonly onDismiss: () => void;
}

export const UpdateBanner = ({ needRefresh, onUpdate, onDismiss }: UpdateBannerProps) => {
  if (!needRefresh) return null;
  return (
    <div class="update-banner" role="status" aria-live="polite">
      <span>Ny version finns</span>
      <div class="update-banner__actions">
        <button type="button" class="button button--primary" onClick={onUpdate}>
          Uppdatera
        </button>
        <button type="button" class="button" onClick={onDismiss}>
          Senare
        </button>
      </div>
    </div>
  );
};
