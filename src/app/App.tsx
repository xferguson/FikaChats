import { useState } from 'preact/hooks';
import { UpdateBanner } from '../pwa/UpdateBanner';
import { type AppUpdate, useAppUpdate } from '../pwa/useAppUpdate';
import { clearAppData } from '../storage/clearAppData';
import { currentBuild, formatBuildInfo } from './buildInfo';
import { SettingsSheet } from './SettingsSheet';

export interface AppProps {
  /** Injectable for tests; production uses the real service-worker hook. */
  readonly useUpdate?: () => AppUpdate;
}

export const App = ({ useUpdate = useAppUpdate }: AppProps) => {
  const pwa = useUpdate();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const buildLabel = formatBuildInfo(currentBuild);

  return (
    <div class="app">
      <UpdateBanner needRefresh={pwa.needRefresh} onUpdate={pwa.update} onDismiss={pwa.dismiss} />
      <header class="topbar">
        <button
          type="button"
          class="icon-button"
          aria-label="Inställningar"
          onClick={() => setSettingsOpen(true)}
        >
          ⚙
        </button>
      </header>
      <main class="splash">
        <img class="splash__icon" src={`${import.meta.env.BASE_URL}icons/icon-192.png`} alt="" />
        <h1>FikaChats</h1>
        <p class="splash__tagline" lang="sv">
          Öva svenska i riktiga situationer.
        </p>
        <p class="splash__soon" lang="sv">
          Kaféet öppnar snart — kommer snart!
        </p>
        <p class="splash__en">Swedish situational practice. Coming soon.</p>
      </main>
      <footer class="footer">{buildLabel}</footer>
      <SettingsSheet
        open={settingsOpen}
        buildLabel={buildLabel}
        onClose={() => setSettingsOpen(false)}
        onCheckUpdate={pwa.checkForUpdate}
        onClearData={() => clearAppData(localStorage)}
        confirm={(message) => window.confirm(message)}
      />
    </div>
  );
};
