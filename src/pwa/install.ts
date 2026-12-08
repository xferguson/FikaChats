/**
 * Install hint logic (T5.3). Pure selection + UA detection, plus a thin browser-side hook
 * (adapter: touches window, matchMedia and an injected Storage).
 */
import { useCallback, useEffect, useState } from 'preact/hooks';
import { STORAGE_PREFIX } from '../storage/clearAppData';

export const INSTALL_DISMISSED_KEY = `${STORAGE_PREFIX}installHintDismissed`;

export type InstallHintKind = 'none' | 'android' | 'ios';

export interface InstallHintInputs {
  readonly standalone: boolean;
  readonly ios: boolean;
  readonly hasPrompt: boolean;
  readonly dismissed: boolean;
}

export const selectInstallHint = (i: InstallHintInputs): InstallHintKind => {
  if (i.standalone || i.dismissed) return 'none';
  if (i.hasPrompt) return 'android';
  if (i.ios) return 'ios';
  return 'none';
};

/** iPhone/iPad Safari (not Chrome/Firefox/Edge on iOS, which differ). */
export const isIosSafari = (userAgent: string): boolean =>
  /iPhone|iPad|iPod/.test(userAgent) &&
  /Safari/.test(userAgent) &&
  !/CriOS|FxiOS|EdgiOS|OPiOS/.test(userAgent);

interface BeforeInstallPromptEvent extends Event {
  readonly prompt: () => Promise<void>;
}

export interface InstallHintState {
  readonly kind: InstallHintKind;
  readonly install: () => void;
  readonly dismiss: () => void;
}

const readDismissed = (storage: Storage): boolean => {
  try {
    return storage.getItem(INSTALL_DISMISSED_KEY) === '1';
  } catch {
    return false;
  }
};

export const useInstallHint = (storage: Storage): InstallHintState => {
  const [prompt, setPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [dismissed, setDismissed] = useState(() => readDismissed(storage));
  const [standalone, setStandalone] = useState(
    () =>
      window.matchMedia?.('(display-mode: standalone)').matches === true ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true,
  );

  useEffect(() => {
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setPrompt(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setPrompt(null);
      setStandalone(true);
    };
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  const dismiss = useCallback(() => {
    setDismissed(true);
    try {
      storage.setItem(INSTALL_DISMISSED_KEY, '1');
    } catch {
      /* storage unavailable: dismissal lasts this session only */
    }
  }, [storage]);

  const install = useCallback(() => {
    if (prompt === null) return;
    void prompt.prompt().finally(() => setPrompt(null));
  }, [prompt]);

  return {
    kind: selectInstallHint({
      standalone,
      ios: isIosSafari(navigator.userAgent),
      hasPrompt: prompt !== null,
      dismissed,
    }),
    install,
    dismiss,
  };
};
