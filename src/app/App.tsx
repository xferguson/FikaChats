import { useMemo, useState } from 'preact/hooks';
import { loadContent as loadBundledContent } from '../content/load';
import type { ValidationResult } from '../content/validate';
import { seedFromNumber } from '../engine/rng';
import { summarise } from '../engine/round';
import { playableScenario } from '../engine/scenarios/playable';
import type { RoundResult, RoundState, Scenario } from '../engine/types';
import { starsFor } from '../grading/stars';
import { parse } from '../parser/parse';
import { UpdateBanner } from '../pwa/UpdateBanner';
import { useInstallHint } from '../pwa/install';
import { InstallHint } from '../ui/install/InstallHint';
import { type AppUpdate, useAppUpdate } from '../pwa/useAppUpdate';
import { clearAppData } from '../storage/clearAppData';
import { createProgressStore } from '../storage/progressStore';
import type { FlaggedInput, MissedInput, ProgressStore } from '../storage/types';
import { seedFromSearch, twistsFromSearch } from './seedParam';
import { currentBuild, formatBuildInfo } from './buildInfo';
import { CafeScreen } from './CafeScreen';
import { EndScreen } from './EndScreen';
import { SettingsSheet } from './SettingsSheet';
import { ParserDataSheet } from '../ui/debug/ParserDataSheet';
import { scenarioEntries } from '../engine/scenarios';
import { PlayButtonsContext } from '../ui/speech/PlayButtonsContext';
import { ScenarioPicker } from '../ui/picker/ScenarioPicker';
import './app.css';

type Screen =
  | { readonly name: 'start' }
  | { readonly name: 'cafe'; readonly scenario: Scenario; readonly seed: string }
  | { readonly name: 'end'; readonly result: RoundResult; readonly state: RoundState };

/** The play screen for a finished round's scenario, or the start screen if it is not playable. */
const replay = (scenarioId: string, seed: string): Screen => {
  const scenario = playableScenario(scenarioId);
  return scenario ? { name: 'cafe', scenario, seed } : { name: 'start' };
};

// Shell-level entropy for a fresh round seed (the pure core never reads Math.random).
const freshSeed = (): string =>
  seedFromSearch(window.location.search) ?? seedFromNumber(Math.floor(Math.random() * 0x100000000));

export interface AppProps {
  /** Injectable for tests; production uses the real service-worker hook. */
  readonly useUpdate?: () => AppUpdate;
  /** Injectable for tests; production loads the bundled content. */
  readonly loadContent?: () => ValidationResult;
  /** Injectable for tests; production uses localStorage. */
  readonly store?: ProgressStore;
  readonly newSeed?: () => string;
  readonly now?: () => string;
}

export const App = ({
  useUpdate = useAppUpdate,
  loadContent = loadBundledContent,
  store: injectedStore,
  newSeed = freshSeed,
  now = () => new Date().toISOString(),
}: AppProps) => {
  const pwa = useUpdate();
  const install = useInstallHint(localStorage);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const loaded = useMemo(loadContent, [loadContent]);
  const store = useMemo(() => injectedStore ?? createProgressStore(localStorage), [injectedStore]);
  const [parserDataOpen, setParserDataOpen] = useState(false);
  const [misses, setMisses] = useState<readonly MissedInput[]>(() => store.loadMisses?.() ?? []);
  const [flags, setFlags] = useState<readonly FlaggedInput[]>(() => store.loadFlags());
  const [showPlayButtons, setShowPlayButtons] = useState(
    () => store.loadShowPlayButtons?.() ?? true,
  );
  const [screen, setScreen] = useState<Screen>({ name: 'start' });
  const [playedCount, setPlayedCount] = useState(() => store.loadResults().length);
  const buildLabel = formatBuildInfo(currentBuild);

  return (
    <PlayButtonsContext.Provider value={showPlayButtons}>
      <div class="app">
        <UpdateBanner needRefresh={pwa.needRefresh} onUpdate={pwa.update} onDismiss={pwa.dismiss} />
        <InstallHint kind={install.kind} onInstall={install.install} onDismiss={install.dismiss} />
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
        {loaded.errors.length > 0 ? (
          <main class="error-state" role="alert" lang="sv">
            <h1>Något gick fel</h1>
            <p>Innehållet kunde inte laddas. Försök igen senare.</p>
          </main>
        ) : screen.name === 'start' ? (
          <ScenarioPicker
            entries={scenarioEntries}
            playedCount={playedCount}
            results={store.loadResults()}
            onPick={(id) => {
              const scenario = playableScenario(id);
              if (scenario) setScreen({ name: 'cafe', scenario, seed: newSeed() });
            }}
          />
        ) : screen.name === 'cafe' ? (
          <CafeScreen
            key={screen.seed}
            content={loaded.content}
            parse={parse}
            scenario={screen.scenario}
            seed={screen.seed}
            twists={twistsFromSearch(window.location.search)}
            onFlag={({ text, beat }) => {
              store.saveFlag({
                text,
                scenarioId: screen.scenario.id,
                beat,
                seed: screen.seed,
                flaggedAt: now(),
              });
              setFlags(store.loadFlags());
            }}
            onMiss={(miss) => store.saveMiss?.({ ...miss, missedAt: now() })}
            onComplete={(state) => {
              const base = summarise(
                state,
                now(),
                new Map(loaded.content.nouns.map((n) => [n.id, n.category])),
              );
              const result = { ...base, stars: starsFor(base.taskCompleted, base.errors) };
              store.saveResult(result);
              setPlayedCount(store.loadResults().length);
              setScreen({ name: 'end', result, state });
            }}
          />
        ) : (
          <EndScreen
            result={screen.result}
            models={{ state: screen.state, content: loaded.content }}
            onRetry={() => setScreen(replay(screen.result.scenarioId, screen.result.seed))}
            onNewRound={() => setScreen(replay(screen.result.scenarioId, newSeed()))}
          />
        )}
        <footer class="footer">{buildLabel}</footer>
        <SettingsSheet
          open={settingsOpen}
          buildLabel={buildLabel}
          onClose={() => setSettingsOpen(false)}
          onCheckUpdate={pwa.checkForUpdate}
          onClearData={() => clearAppData(localStorage)}
          onOpenParserData={() => {
            setFlags(store.loadFlags());
            setMisses(store.loadMisses?.() ?? []);
            setSettingsOpen(false);
            setParserDataOpen(true);
          }}
          showPlayButtons={showPlayButtons}
          onTogglePlayButtons={(show) => {
            setShowPlayButtons(show);
            store.saveShowPlayButtons?.(show);
          }}
          confirm={(message) => window.confirm(message)}
        />
        <ParserDataSheet
          open={parserDataOpen}
          flags={flags}
          misses={misses}
          onClose={() => setParserDataOpen(false)}
          onClear={() => {
            store.clearFlags?.();
            store.clearMisses?.();
            setFlags(store.loadFlags());
            setMisses(store.loadMisses?.() ?? []);
          }}
          copy={(text) => navigator.clipboard.writeText(text)}
        />
      </div>
    </PlayButtonsContext.Provider>
  );
};
