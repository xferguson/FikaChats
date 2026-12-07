/**
 * Validates every JSON file under /content against its schema.
 * Run alone with `npm run validate:content`. This is the CI gate for content PRs.
 */
import { describe, expect, it } from 'vitest';
import { validateContentFiles } from './validate';

const files = import.meta.glob<unknown>('/content/**/*.json', { eager: true, import: 'default' });

describe('repository content', () => {
  const result = validateContentFiles(
    Object.fromEntries(Object.entries(files).map(([path, value]) => [path.slice(1), value])),
  );

  it('has no schema errors', () => {
    expect(result.errors).toEqual([]);
  });
});
