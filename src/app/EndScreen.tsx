import type { Content } from '../content/validate';
import type { RoundResult, RoundState } from '../engine/types';
import { ResultsView } from '../ui/results';

export interface EndScreenProps {
  readonly result: RoundResult;
  readonly onRetry: () => void;
  readonly onNewRound: () => void;
  readonly models?: { readonly state: RoundState; readonly content: Content };
}

export const EndScreen = (props: EndScreenProps) => <ResultsView {...props} />;
