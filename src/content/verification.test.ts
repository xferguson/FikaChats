/**
 * Provenance gate (T2.7, T7.1, CLAUDE.md §5): an entry may only be `verified` if its `source` points
 * at something that was actually looked up (a URL), and never admits that it came from memory.
 * Every `uncertain` entry must say why in `notes`. Entries are read raw (uncertain ones included).
 *
 * Attestation standard (T7.1): a phrase with no dictionary example may be `verified` by attestation
 * in real text only when `source` lists >=2 URLs from different hosts, says "attested in text, no
 * native check", and `notes` quotes the matched snippet. "Free combination of attested words" is not
 * enough for a whole line: it stays uncertain.
 */
import { describe, expect, it } from 'vitest';

type Raw = { readonly source?: unknown; readonly confidence?: unknown; readonly notes?: unknown };

const files = import.meta.glob<Raw>('/content/{nouns,adjectives,words,lines}/**/*.json', {
  eager: true,
  import: 'default',
});
const entries = Object.entries(files);

const HAS_URL = /https?:\/\/\S+/;
const URL_G = /https?:\/\/[^\s)\];,"]+/g;
const ATTESTED = /attested in text, no native check/i;
const FREE_COMBINATION = /free combination/i;
const SNIPPET = /[“"][^”"]{8,}[”"]/;
const ADMITS_NO_LOOKUP =
  /lexical knowledge|own knowledge|author'?s|unavailable|unreachable|not verified|not checked|from memory/i;

/** Problems with a verified entry's attestation claim (empty list = fine). */
function attestationProblems(raw: Raw): readonly string[] {
  if (raw.confidence !== 'verified') return [];
  const source = String(raw.source ?? '');
  const problems: string[] = [];
  if (FREE_COMBINATION.test(source)) problems.push('free combination is not whole-phrase evidence');
  if (ATTESTED.test(source)) {
    const hosts = new Set((source.match(URL_G) ?? []).map((u) => new URL(u).host));
    if (hosts.size < 2) problems.push('attestation needs >=2 distinct hosts');
    if (!SNIPPET.test(String(raw.notes ?? '')))
      problems.push('attestation needs a quoted snippet in notes');
  }
  return problems;
}

describe('attestation standard (T7.1)', () => {
  const ok = {
    confidence: 'verified',
    source:
      'Korp https://ws.spraakbanken.gu.se/a; SO https://svenska.se/so/?id=1. Attested in text, no native check',
    notes: 'Korp: "vad får det vara" in a Flashback post.',
  };
  it('accepts a well-formed attestation', () => {
    expect(attestationProblems(ok)).toEqual([]);
  });
  it('rejects fewer than two distinct hosts', () => {
    const source =
      'https://ws.spraakbanken.gu.se/a https://ws.spraakbanken.gu.se/b attested in text, no native check';
    expect(attestationProblems({ ...ok, source })).not.toEqual([]);
  });
  it('rejects a missing quoted snippet', () => {
    expect(attestationProblems({ ...ok, notes: 'seen it somewhere' })).not.toEqual([]);
  });
  it('rejects a free combination of words', () => {
    const source = 'https://svenska.se/x Free combination of attested words';
    expect(attestationProblems({ ...ok, source })).not.toEqual([]);
  });
  it('ignores uncertain entries', () => {
    expect(attestationProblems({ confidence: 'uncertain', source: 'x' })).toEqual([]);
  });
  it.each(entries)('%s: verified attestation claims hold', (_path, raw) => {
    expect(attestationProblems(raw)).toEqual([]);
  });
});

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
