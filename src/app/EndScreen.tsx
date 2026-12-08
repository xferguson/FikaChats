export interface EndScreenProps {
  readonly taskCompleted: boolean;
  readonly seed: string;
  readonly onAgain: () => void;
}

export const EndScreen = ({ taskCompleted, seed, onAgain }: EndScreenProps) => (
  <main class="splash">
    <h1 lang="sv">Klart!</h1>
    <p lang="sv">{taskCompleted ? 'Uppdraget är klart.' : 'Rundan är slut.'}</p>
    <p class="splash__en">Seed: {seed}</p>
    <button type="button" class="primary-button" onClick={onAgain}>
      Spela igen
    </button>
  </main>
);
