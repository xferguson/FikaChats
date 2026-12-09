import { mkdirSync, writeFileSync } from 'node:fs';
import { validateContentFiles } from '../content/validate';
import { miniContent } from '../test/fixtures/miniContent';
import {
  computeCoverage,
  formatReport,
  includeUncertain,
  MIN_ACCEPT_RATE,
  MIN_ERROR_RECALL,
  MIN_REJECT_PRECISION,
  type CoverageReport,
} from './coverage';
import { parse } from './parse';

const files = import.meta.glob<unknown>('/content/**/*.json', { eager: true, import: 'default' });
const rawFiles = Object.fromEntries(
  Object.entries(files).map(([path, value]) => [path.slice(1), value]),
);
/** Production view: uncertain entries excluded, exactly as in the app. */
const real = validateContentFiles(rawFiles);
/** Parser view: uncertain entries included, so unverified nouns do not mask pattern gaps. */
const parserView = validateContentFiles(includeUncertain(rawFiles));

describe('computeCoverage (unit)', () => {
  const corpus = [
    {
      id: 'c',
      intent: 'greet',
      accept: [{ text: 'Hej' }, { text: 'Hejsan' }, { text: 'Blorp' }],
      reject: [{ text: 'qwerty' }, { text: 'Hej' }],
      errors: [
        { text: 'Hej', expect: [{ type: 'gender' as const, word: 'en' }] },
        { text: 'Hejsan', expect: [] },
      ],
    },
  ];
  const content = { ...miniContent, patterns: real.content.patterns, corpus };
  const report = computeCoverage(content, parse);

  it('counts accepted phrases and lists the false "Förlåt?" ones', () => {
    expect(report.accept.total).toBe(3);
    expect(report.accept.passed).toBe(2);
    expect(report.accept.rate).toBeCloseTo(2 / 3);
    expect(report.accept.failures.map((f) => f.text)).toEqual(['Blorp']);
  });

  it('reports reject precision and the wrongly understood phrases', () => {
    expect(report.reject.total).toBe(2);
    expect(report.reject.precision).toBeCloseTo(0.5);
    expect(report.reject.failures.map((f) => f.text)).toEqual(['Hej']);
  });

  it('reports error recall by expected error', () => {
    expect(report.errors.expected).toBe(1);
    expect(report.errors.detected).toBe(0);
    expect(report.errors.recall).toBe(0);
  });

  it('treats empty denominators as 1 (nothing to miss)', () => {
    const empty = computeCoverage({ ...miniContent, corpus: [] }, parse);
    expect(empty.accept.rate).toBe(1);
    expect(empty.reject.precision).toBe(1);
    expect(empty.errors.recall).toBe(1);
  });

  it('formats a markdown report', () => {
    const md = formatReport(report, report);
    expect(md).toContain('# Parser coverage report');
    expect(md).toContain('Accept rate');
    expect(md).toContain('Blorp');
  });
});

describe('includeUncertain', () => {
  it('marks uncertain entries verified without mutating the input', () => {
    const input = { 'content/nouns/x.json': { id: 'x', confidence: 'uncertain', notes: 'n' } };
    const out = includeUncertain(input);
    expect(out['content/nouns/x.json']).toEqual({ id: 'x', confidence: 'verified', notes: 'n' });
    expect(input['content/nouns/x.json'].confidence).toBe('uncertain');
    expect(includeUncertain({ a: 3, b: null })).toEqual({ a: 3, b: null });
  });
});

describe('parser coverage on real content', () => {
  it('content validates', () => {
    expect(real.errors).toEqual([]);
    expect(parserView.errors).toEqual([]);
  });

  const report: CoverageReport = computeCoverage(parserView.content, parse);
  const production: CoverageReport = computeCoverage(real.content, parse);

  if (process.env['PARSER_REPORT'] !== undefined) {
    it('writes the report', () => {
      mkdirSync('coverage', { recursive: true });
      writeFileSync('coverage/parser-report.md', formatReport(report, production));
    });
  }

  it('gates accept rate at >= 85% (T3.6 raised it from 80%)', () => {
    expect(MIN_ACCEPT_RATE).toBeGreaterThanOrEqual(0.85);
  });

  it(`accepts at least ${MIN_ACCEPT_RATE * 100}% of correct phrases`, () => {
    expect(
      report.accept.rate,
      `false "Förlåt?": ${report.accept.failures.map((f) => f.text).join(' | ')}`,
    ).toBeGreaterThanOrEqual(MIN_ACCEPT_RATE);
  });

  it(`rejects at least ${MIN_REJECT_PRECISION * 100}% of off-topic phrases`, () => {
    expect(
      report.reject.precision,
      `wrongly understood: ${report.reject.failures.map((f) => f.text).join(' | ')}`,
    ).toBeGreaterThanOrEqual(MIN_REJECT_PRECISION);
  });

  it(`detects at least ${MIN_ERROR_RECALL * 100}% of corpus grammar errors (T6.3)`, () => {
    expect(MIN_ERROR_RECALL).toBeGreaterThanOrEqual(0.65);
    expect(
      report.errors.recall,
      `missed: ${report.errors.missed.map((f) => `${f.text} (${f.detail})`).join(' | ')}`,
    ).toBeGreaterThanOrEqual(MIN_ERROR_RECALL);
  });
});
