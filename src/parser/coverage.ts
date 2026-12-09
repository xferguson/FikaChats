/**
 * Parser coverage harness: runs the parser over the corpus and measures the
 * riskiest assumption (does it understand real learner Swedish?). Pure.
 */
import type { Content } from '../content/validate';
import { checkAgreement } from '../grading/agreement';
import type { Parse } from './types';

/** Gated thresholds. Raise over time; never lower. */
export const MIN_ACCEPT_RATE = 0.95;
export const MIN_REJECT_PRECISION = 0.95;
/** Share of expected corpus grammar errors that must be detected (T6.3). */
export const MIN_ERROR_RECALL = 0.86;

export interface CaseFailure {
  readonly intent: string;
  readonly text: string;
  readonly detail: string;
}

export interface CoverageReport {
  readonly accept: {
    readonly total: number;
    readonly passed: number;
    readonly rate: number;
    readonly failures: readonly CaseFailure[];
  };
  readonly reject: {
    readonly total: number;
    readonly passed: number;
    readonly precision: number;
    readonly failures: readonly CaseFailure[];
  };
  readonly errors: {
    readonly expected: number;
    readonly detected: number;
    readonly recall: number;
    readonly missed: readonly CaseFailure[];
  };
}

const ratio = (n: number, d: number): number => (d === 0 ? 1 : n / d);

export const computeCoverage = (content: Content, parse: Parse): CoverageReport => {
  const intents = [...new Set(content.corpus.map((c) => c.intent))];
  const run = (text: string) => parse(text, { content, expectedIntents: intents });

  const acceptFailures: CaseFailure[] = [];
  const rejectFailures: CaseFailure[] = [];
  const missed: CaseFailure[] = [];
  let acceptTotal = 0;
  let rejectTotal = 0;
  let expected = 0;
  let detected = 0;

  for (const file of content.corpus) {
    for (const { text } of file.accept) {
      acceptTotal++;
      const r = run(text);
      if (r.kind === 'understood') {
        if (r.intents[0]?.intent === file.intent) continue;
        acceptFailures.push({
          intent: file.intent,
          text,
          detail: `understood as ${r.intents[0]?.intent ?? 'nothing'}`,
        });
      } else {
        acceptFailures.push({ intent: file.intent, text, detail: r.reason });
      }
    }
    for (const { text } of file.reject) {
      rejectTotal++;
      const r = run(text);
      if (r.kind === 'understood') {
        rejectFailures.push({
          intent: file.intent,
          text,
          detail: `understood as ${r.intents[0]?.intent ?? 'nothing'}`,
        });
      }
    }
    for (const { text, expect } of file.errors) {
      const r = run(text);
      // Recall measures the grammar checker, so a sentence the parser misses is still checked
      // directly (parser misses are gated by the accept rate instead).
      const found = r.kind === 'understood' ? r.errors : checkAgreement(r.tokens, content);
      for (const e of expect) {
        expected++;
        if (found.some((f) => f.type === e.type && f.word === e.word)) detected++;
        else missed.push({ intent: file.intent, text, detail: `${e.type}: ${e.word}` });
      }
    }
  }

  return {
    accept: {
      total: acceptTotal,
      passed: acceptTotal - acceptFailures.length,
      rate: ratio(acceptTotal - acceptFailures.length, acceptTotal),
      failures: acceptFailures,
    },
    reject: {
      total: rejectTotal,
      passed: rejectTotal - rejectFailures.length,
      precision: ratio(rejectTotal - rejectFailures.length, rejectTotal),
      failures: rejectFailures,
    },
    errors: { expected, detected, recall: ratio(detected, expected), missed },
  };
};

/**
 * Returns the raw content files with every `confidence: "uncertain"` flipped to "verified".
 * Used only to measure parser coverage: uncertain nouns are excluded from rounds, but their
 * absence must not hide (or fake) gaps in the patterns. Does not mutate its input.
 */
export const includeUncertain = (
  files: Readonly<Record<string, unknown>>,
): Readonly<Record<string, unknown>> =>
  Object.fromEntries(
    Object.entries(files).map(([path, raw]) => [
      path,
      typeof raw === 'object' &&
      raw !== null &&
      'confidence' in raw &&
      raw.confidence === 'uncertain'
        ? { ...raw, confidence: 'verified' }
        : raw,
    ]),
  );

const pct = (x: number): string => `${(x * 100).toFixed(1)}%`;
const list = (items: readonly CaseFailure[]): string =>
  items.length === 0
    ? '_none_\n'
    : items.map((f) => `- [${f.intent}] "${f.text}" (${f.detail})`).join('\n') + '\n';

/** `production` (optional): the same metrics with uncertain content excluded, as the app sees it. */
export const formatReport = (r: CoverageReport, production?: CoverageReport): string =>
  [
    '# Parser coverage report',
    '',
    '| Metric | Result | Count | Gate |',
    '| --- | --- | --- | --- |',
    `| Accept rate | ${pct(r.accept.rate)} | ${r.accept.passed}/${r.accept.total} | >= ${pct(MIN_ACCEPT_RATE)} |`,
    `| Reject precision | ${pct(r.reject.precision)} | ${r.reject.passed}/${r.reject.total} | >= ${pct(MIN_REJECT_PRECISION)} |`,
    `| Error recall | ${pct(r.errors.recall)} | ${r.errors.detected}/${r.errors.expected} | >= ${pct(MIN_ERROR_RECALL)} |`,
    ...(production === undefined
      ? []
      : [
          '',
          `Production content (uncertain entries excluded): accept rate ${pct(production.accept.rate)} (${production.accept.passed}/${production.accept.total}), reject precision ${pct(production.reject.precision)}. Not gated; rises as uncertain entries are verified.`,
        ]),
    '',
    '## False "Förlåt?" (accept phrases not understood)',
    list(r.accept.failures),
    '## Wrongly understood (reject phrases accepted)',
    list(r.reject.failures),
    '## Missed errors',
    list(r.errors.missed),
  ].join('\n');
