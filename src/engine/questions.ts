/**
 * Menu questions ("Vad kostar…?", "Har ni…?"). Pure: answers come from `Round.menu` and
 * content lines, and never advance the dialogue beat. Dietary questions are answered as
 * unavailable because the menu carries no dietary data yet.
 */
import type { Content } from '../content/validate';
import { pick } from './rng';
import type { MenuItem, ParsedIntent, RngState, Turn } from './types';

export const ASK_PRICE = 'ask-price';
export const ASK_HAVE = 'ask-have';
export const QUESTION_INTENTS: readonly string[] = [ASK_PRICE, ASK_HAVE];

export interface QuestionContext {
  readonly menu: readonly MenuItem[];
  readonly scenarioId: string;
  readonly content: Content;
  readonly rng: RngState;
}

const BEAT_PRICE = 'answer-price';
const BEAT_YES = 'answer-have-yes';
const BEAT_NO = 'answer-have-no';

const capitalise = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);

const lineTurn = (
  ctx: QuestionContext,
  beat: string,
  fill: (text: string, gloss: boolean) => string = (t) => t,
): readonly Turn[] => {
  const candidates = ctx.content.lines.filter(
    (l) => l.scenario === ctx.scenarioId && l.beat === beat,
  );
  const [chosen] = pick(ctx.rng, candidates);
  return chosen
    ? [{ speaker: 'barista', text: fill(chosen.sv, false), glossEn: fill(chosen.glossEn, true) }]
    : [];
};

/** Barista turns answering a menu question, or none if `intent` is not a question. */
export const answerQuestion = (intent: ParsedIntent, ctx: QuestionContext): readonly Turn[] => {
  if (!QUESTION_INTENTS.includes(intent.intent)) return [];
  const itemId = intent.slots.find((s) => s.slot === 'item')?.value;
  const entry = itemId === undefined ? undefined : ctx.menu.find((m) => m.nounId === itemId);

  if (entry === undefined || !entry.available) return lineTurn(ctx, BEAT_NO);
  if (intent.intent === ASK_HAVE) return lineTurn(ctx, BEAT_YES);

  const noun = ctx.content.nouns.find((n) => n.id === entry.nounId);
  const svName = capitalise(noun?.forms.defSg ?? entry.nounId);
  const enName = capitalise(`the ${noun?.glossEn ?? entry.nounId}`);
  return lineTurn(ctx, BEAT_PRICE, (t, gloss) =>
    t
      .replaceAll('{item}', gloss ? enName : svName)
      .replaceAll('{price}', String(entry.price)),
  );
};
