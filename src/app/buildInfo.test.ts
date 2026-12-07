import { describe, expect, it } from 'vitest';
import { formatBuildInfo } from './buildInfo';

describe('formatBuildInfo', () => {
  it('formats version, short sha and date (YYYY-MM-DD)', () => {
    expect(
      formatBuildInfo({ version: '0.1.0', sha: 'abc1234', date: '2026-12-07T10:20:30.000Z' }),
    ).toBe('v0.1.0 · abc1234 · 2026-12-07');
  });

  it('tolerates an unparseable date by showing it verbatim', () => {
    expect(formatBuildInfo({ version: '1.0.0', sha: 'dev', date: 'unknown' })).toBe(
      'v1.0.0 · dev · unknown',
    );
  });
});
