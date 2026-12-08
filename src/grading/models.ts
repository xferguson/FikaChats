/**
 * Layer 3, "was it natural?": native-style model answers for the beats the learner went through.
 * Pure and deterministic: the choice of phrasings is seeded by the round seed, and every Swedish
 * form comes from content (lexicon + models), never from code.
 */
import type { Content } from '../content/validate';
import { CAFE_BEATS } from '../engine/round';
import { pick, rngAt } from '../engine/rng';
import type { OrderLine, RngState, RoundState } from '../engine/types';

export interface ModelAnswerView {
  readonly sv: string;
  readonly glossEn: string;
}

export interface ModelBeat {
  readonly beat: string;
  readonly answers: readonly ModelAnswerView[];
}

/** How many phrasings are shown per beat. */
export const MAX_ANSWERS_PER_BEAT = 3;

const ITEM_SLOT = '{item}';
const ORDER_BEAT = 'order';

interface Phrasing {
  readonly sv: string;
  readonly glossEn: string;
}

/** Item phrase (Swedish, English) for the first ordered line, e.g. "en kanelbulle". */
const itemPhrase = (
  content: Content,
  line: OrderLine,
): { readonly sv: string; readonly en: string } | undefined => {
  const noun = content.nouns.find((n) => n.id === line.nounId);
  if (!noun) return undefined;
  if (line.quantity <= 1) {
    const gender = noun.servingGender ?? noun.gender;
    const article = content.words.find(
      (w) => w.pos === 'article' && w.definiteness === 'indefinite' && w.gender === gender,
    );
    if (!article) return undefined;
    return { sv: `${article.form} ${noun.forms.indefSg}`, en: `a ${noun.glossEn}` };
  }
  const numeral = content.words.find((w) => w.pos === 'numeral' && w.value === line.quantity);
  const plural = noun.forms.indefPl ?? noun.forms.indefSg;
  return {
    sv: `${numeral?.form ?? String(line.quantity)} ${plural}`,
    en: `${line.quantity} × ${noun.glossEn}`,
  };
};

/** Seeded choice of up to `count` distinct items, without mutating the input. */
const pickMany = <T>(rng: RngState, items: readonly T[], count: number): readonly T[] => {
  const chosen: T[] = [];
  let remaining = items;
  let r = rng;
  while (chosen.length < count && remaining.length > 0) {
    const [value, next] = pick(r, remaining);
    r = next;
    if (value === undefined) break;
    chosen.push(value);
    remaining = remaining.filter((x) => x !== value);
  }
  return chosen;
};

/**
 * Model answers per beat, filled with this round's items. Empty until the round is completed
 * (the UI shows the locked state). A beat with no models, or an order beat with nothing ordered,
 * is omitted.
 */
export const renderModels = (state: RoundState, content: Content): readonly ModelBeat[] => {
  if (state.status !== 'completed') return [];
  const { scenarioId, seed } = state.round;
  const first = state.order[0];
  const item = first ? itemPhrase(content, first) : undefined;

  return CAFE_BEATS.flatMap((b, index): readonly ModelBeat[] => {
    if (b.beat === ORDER_BEAT && !item) return [];
    const phrasings: readonly Phrasing[] = content.models
      .filter((m) => m.scenario === scenarioId && m.beat === b.beat)
      .flatMap((m) => m.sv.map((sv) => ({ sv, glossEn: m.glossEn })));
    const answers = pickMany(rngAt(seed, index), phrasings, MAX_ANSWERS_PER_BEAT).map((p) => ({
      sv: p.sv.replaceAll(ITEM_SLOT, item?.sv ?? ''),
      glossEn: p.glossEn.replaceAll(ITEM_SLOT, item?.en ?? ''),
    }));
    return answers.length > 0 ? [{ beat: b.beat, answers }] : [];
  });
};
