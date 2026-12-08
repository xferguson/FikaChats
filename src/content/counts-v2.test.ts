/**
 * Content v2 (T3.6): muffins is the verified lemma (svenska.se has no "muffin"), and the slice-3
 * clarify / anything-else lines are verified so their branches are playable.
 */
import { describe, expect, it } from 'vitest';
import { NounEntry } from './schema';

type Raw = { readonly id?: unknown; readonly confidence?: unknown };

const nouns = Object.values(
  import.meta.glob<unknown>('/content/nouns/*.json', { eager: true, import: 'default' }),
).map((x) => NounEntry.parse(x));
const lines = Object.values(
  import.meta.glob<Raw>('/content/lines/cafe/*.json', { eager: true, import: 'default' }),
);

describe('content v2', () => {
  it('has muffins (verified) and no "muffin" lemma', () => {
    expect(nouns.find((n) => n.id === 'muffins')?.confidence).toBe('verified');
    expect(nouns.some((n) => n.lemma === 'muffin')).toBe(false);
  });

  it.each([
    'clarify-size-vilken',
    'clarify-milk-vilken',
    'clarify-here-or-togo',
    'anything-else-nagot-mer',
    'anything-else-var-det',
  ])('line %s is verified', (id) => {
    expect(lines.find((l) => l.id === id)?.confidence).toBe('verified');
  });
});
