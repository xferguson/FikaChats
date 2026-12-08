/**
 * Provenance gate (T2.7, CLAUDE.md §5): an entry may only be `verified` if its `source` points at
 * something that was actually looked up (a URL), and never admits that it came from memory.
 * Every `uncertain` entry must say why in `notes`. Entries are read raw (uncertain ones included).
 */
import { describe, expect, it } from 'vitest';

type Raw = { readonly source?: unknown; readonly confidence?: unknown; readonly notes?: unknown };

const files = import.meta.glob<Raw>('/content/{nouns,adjectives,words,lines}/**/*.json', {
  eager: true,
  import: 'default',
});
const entries = Object.entries(files);

const HAS_URL = /https?:\/\/\S+/;
const ADMITS_NO_LOOKUP =
  /lexical knowledge|own knowledge|author'?s|unavailable|unreachable|not verified|not checked|from memory/i;

describe('content provenance', () => {
  it('finds content files to check', () => {
    expect(entries.length).toBeGreaterThan(50);
  });

  it.each(entries)('%s: a verified entry cites a looked-up URL', (_path, raw) => {
    if (raw.confidence !== 'verified') return;
    const source = String(raw.source ?? '');
    expect(source).toMatch(HAS_URL);
    expect(source).not.toMatch(ADMITS_NO_LOOKUP);
  });

  it.each(entries)('%s: an uncertain entry explains why in notes', (_path, raw) => {
    if (raw.confidence !== 'uncertain') return;
    expect(String(raw.notes ?? '').length).toBeGreaterThan(20);
    expect(String(raw.notes)).not.toMatch(ADMITS_NO_LOOKUP);
  });
});
