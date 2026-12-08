import type { RoundResult } from '../engine/types';
import { ResultsView } from '../ui/results';

export interface EndScreenProps {
  readonly result: RoundResult;
  readonly onRetry: () => void;
  readonly onNewRound: () => void;
}

export const EndScreen = (props: EndScreenProps) => <ResultsView {...props} />;
