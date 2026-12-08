export interface StartScreenProps {
  readonly playedCount: number;
  readonly onStart: () => void;
}

export const StartScreen = ({ playedCount, onStart }: StartScreenProps) => (
  <main class="splash">
    <img class="splash__icon" src={`${import.meta.env.BASE_URL}icons/icon-192.png`} alt="" />
    <h1>FikaChats</h1>
    <p class="splash__tagline" lang="sv">
      Beställ på ett kafé
    </p>
    <button type="button" class="primary-button" onClick={onStart}>
      Start
    </button>
    <p class="splash__en" lang="sv">
      Spelade rundor: {playedCount}
    </p>
  </main>
);
