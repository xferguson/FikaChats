/**
 * Pattern mini-language matcher (documented in README.md). Pure and total.
 */
import type { Content } from '../content/validate';
import type { LexemeMatch, SlotValue, Token } from '../engine/types';
import type { Lexicon } from './lexicon';

type Element =
  | { readonly kind: 'word'; readonly word: string }
  | { readonly kind: 'optional'; readonly word: string }
  | { readonly kind: 'filler' }
  | { readonly kind: 'item' }
  | { readonly kind: 'items' }
  | { readonly kind: 'fixed'; readonly slot: string; readonly value: string };

export const compilePattern = (pattern: string): readonly Element[] =>
  pattern
    .toLowerCase()
    .split(/\s+/)
    .filter((part) => part !== '')
    .map((part): Element => {
      if (part === '*') return { kind: 'filler' };
      if (part === '{item}') return { kind: 'item' };
      if (part === '{items}') return { kind: 'items' };
      const fixed = /^\{(\w+)=(.+)\}$/u.exec(part);
      if (fixed?.[1] !== undefined && fixed[2] !== undefined)
        return { kind: 'fixed', slot: fixed[1], value: fixed[2] };
      const optional = /^\[(.+)\]$/u.exec(part);
      if (optional?.[1] !== undefined) return { kind: 'optional', word: optional[1] };
      return { kind: 'word', word: part };
    });

const find = (
  lexicon: Lexicon,
  norm: string | undefined,
  pos: LexemeMatch['pos'],
): LexemeMatch | undefined =>
  norm === undefined ? undefined : lexicon.get(norm)?.find((m) => m.pos === pos);

const isAdjective = (norm: string | undefined, content: Content): boolean =>
  norm !== undefined &&
  content.adjectives.some((a) => Object.values(a.forms).some((f) => f.toLowerCase() === norm));

/** Skips any adjectives starting at `at`; returns the index after them. */
const skipAdjectives = (norms: readonly string[], at: number, content: Content): number => {
  let cursor = at;
  while (isAdjective(norms[cursor], content)) cursor++;
  return cursor;
};

/** The normalised form of the word-list entry `norm` belongs to, if it is in word list `group`. */
const matchGroup = (
  content: Content,
  group: string,
  norm: string | undefined,
): string | undefined =>
  norm === undefined
    ? undefined
    : content.words
        .find((w) => w.group === group && w.form.toLowerCase() === norm)
        ?.form.toLowerCase();

/** `{item}`: optional article or numeral (or digits), then a noun form. */
const matchItem = (
  norms: readonly string[],
  at: number,
  content: Content,
  lexicon: Lexicon,
): { readonly slot: SlotValue; readonly used: number } | undefined => {
  const first = norms[at];
  let quantity = 1;
  let nounAt = at;
  let determined = false;
  if (first !== undefined && /^\d+$/u.test(first)) {
    quantity = Number(first);
    nounAt = at + 1;
  } else {
    const numeral = find(lexicon, first, 'numeral');
    const numeric = numeral && content.words.find((w) => w.id === numeral.entryId)?.value;
    if (numeric !== undefined) {
      quantity = numeric;
      nounAt = at + 1;
      determined = true;
    } else if (find(lexicon, first, 'article')) {
      nounAt = at + 1;
      determined = true;
    }
  }
  // Adjectives ("en stor kaffe", "ett litet glas vatten") are skipped; agreement is T2.1's job.
  const head = skipAdjectives(norms, nounAt, content);
  const noun = find(lexicon, norms[head], 'noun');
  if (noun === undefined) return undefined;
  // Container + substance ("ett glas vatten"): the substance is the item.
  const substanceAt = skipAdjectives(norms, head + 1, content);
  const substance = determined ? find(lexicon, norms[substanceAt], 'noun') : undefined;
  const chosen = substance ?? noun;
  const end = substance === undefined ? head + 1 : substanceAt + 1;
  // Modifier "med [adjective] noun" ("en latte med laktosfri mjölk") does not change the item.
  const modifierAt = norms[end] === 'med' ? skipAdjectives(norms, end + 1, content) : -1;
  const hasModifier = modifierAt >= 0 && find(lexicon, norms[modifierAt], 'noun') !== undefined;
  return {
    slot: { slot: 'item', value: chosen.entryId, quantity },
    used: (hasModifier ? modifierAt + 1 : end) - at,
  };
};

/** `{items}`: one item, or several joined by "och". Returns every item and the tokens used. */
const matchItems = (
  norms: readonly string[],
  at: number,
  content: Content,
  lexicon: Lexicon,
): { readonly slots: readonly SlotValue[]; readonly used: number } | undefined => {
  const slots: SlotValue[] = [];
  let cursor = at;
  for (;;) {
    const item = matchItem(norms, cursor, content, lexicon);
    if (item === undefined) return undefined;
    slots.push(item.slot);
    cursor += item.used;
    if (norms[cursor] !== 'och') return { slots, used: cursor - at };
    cursor += 1;
  }
};

const matchFrom = (
  elements: readonly Element[],
  ei: number,
  norms: readonly string[],
  ti: number,
  content: Content,
  lexicon: Lexicon,
): readonly SlotValue[] | undefined => {
  const element = elements[ei];
  if (element === undefined) return ti === norms.length ? [] : undefined;
  const rest = (nextEi: number, nextTi: number) =>
    matchFrom(elements, nextEi, norms, nextTi, content, lexicon);

  switch (element.kind) {
    case 'word':
      return norms[ti] === element.word ? rest(ei + 1, ti + 1) : undefined;
    case 'optional':
      return (norms[ti] === element.word ? rest(ei + 1, ti + 1) : undefined) ?? rest(ei + 1, ti);
    case 'filler':
      for (let skip = 0; ti + skip <= norms.length; skip++) {
        const result = rest(ei + 1, ti + skip);
        if (result !== undefined) return result;
      }
      return undefined;
    case 'fixed': {
      // `@group`: any content word whose `group` matches; otherwise the literal word.
      const value = element.value.startsWith('@')
        ? matchGroup(content, element.value.slice(1), norms[ti])
        : norms[ti] === element.value
          ? element.value
          : undefined;
      if (value === undefined) return undefined;
      const result = rest(ei + 1, ti + 1);
      return result && [{ slot: element.slot, value }, ...result];
    }
    case 'item': {
      const item = matchItem(norms, ti, content, lexicon);
      if (item === undefined) return undefined;
      const result = rest(ei + 1, ti + item.used);
      return result && [item.slot, ...result];
    }
    case 'items': {
      const items = matchItems(norms, ti, content, lexicon);
      if (items === undefined) return undefined;
      const result = rest(ei + 1, ti + items.used);
      return result && [...items.slots, ...result];
    }
  }
};

/** Match tokens against one pattern; returns the slots on success. */
export const matchPattern = (
  pattern: string,
  tokens: readonly Token[],
  content: Content,
  lexicon: Lexicon,
): readonly SlotValue[] | undefined =>
  matchFrom(
    compilePattern(pattern),
    0,
    tokens.map((t) => t.norm),
    0,
    content,
    lexicon,
  );
