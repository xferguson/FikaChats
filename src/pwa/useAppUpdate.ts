/**
 * Imperative shell around the service worker. Everything with side effects
 * (registration, timers, focus listeners, reloads) lives here and nowhere else.
 */
import { useCallback, useEffect, useRef } from 'preact/hooks';
import { useRegisterSW } from 'virtual:pwa-register/preact';

export interface AppUpdate {
  readonly needRefresh: boolean;
  readonly offlineReady: boolean;
  readonly update: () => void;
  readonly dismiss: () => void;
  readonly checkForUpdate: () => void;
}

export const UPDATE_CHECK_INTERVAL_MS = 60 * 60 * 1000;

export const useAppUpdate = (): AppUpdate => {
  const registrationRef = useRef<ServiceWorkerRegistration | undefined>(undefined);

  const {
    needRefresh: [needRefresh, setNeedRefresh],
    offlineReady: [offlineReady],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_url, reg) {
      registrationRef.current = reg;
    },
    onRegisterError(error) {
      console.error('Service worker registration failed', error);
    },
  });

  const checkForUpdate = useCallback(() => {
    registrationRef.current?.update().catch((error: unknown) => {
      console.warn('Update check failed', error);
    });
  }, []);

  useEffect(() => {
    const interval = window.setInterval(checkForUpdate, UPDATE_CHECK_INTERVAL_MS);
    const onVisible = () => {
      if (document.visibilityState === 'visible') checkForUpdate();
    };
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', checkForUpdate);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', checkForUpdate);
    };
  }, [checkForUpdate]);

  return {
    needRefresh,
    offlineReady,
    update: () => void updateServiceWorker(true),
    dismiss: () => setNeedRefresh(false),
    checkForUpdate,
  };
};
