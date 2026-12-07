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
  | { readonly kind: 'fixed'; readonly slot: string; readonly value: string };

export const compilePattern = (pattern: string): readonly Element[] =>
  pattern
    .toLowerCase()
    .split(/\s+/)
    .filter((part) => part !== '')
    .map((part): Element => {
      if (part === '*') return { kind: 'filler' };
      if (part === '{item}') return { kind: 'item' };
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
  if (first !== undefined && /^\d+$/u.test(first)) {
    quantity = Number(first);
    nounAt = at + 1;
  } else {
    const numeral = find(lexicon, first, 'numeral');
    const numeric = numeral && content.words.find((w) => w.id === numeral.entryId)?.value;
    if (numeric !== undefined) {
      quantity = numeric;
      nounAt = at + 1;
    } else if (find(lexicon, first, 'article')) {
      nounAt = at + 1;
    }
  }
  const noun = find(lexicon, norms[nounAt], 'noun');
  if (noun === undefined) return undefined;
  return { slot: { slot: 'item', value: noun.entryId, quantity }, used: nounAt + 1 - at };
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
      if (norms[ti] !== element.value) return undefined;
      const result = rest(ei + 1, ti + 1);
      return result && [{ slot: element.slot, value: element.value }, ...result];
    }
    case 'item': {
      const item = matchItem(norms, ti, content, lexicon);
      if (item === undefined) return undefined;
      const result = rest(ei + 1, ti + item.used);
      return result && [item.slot, ...result];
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
