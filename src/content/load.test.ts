import { describe, expect, it } from 'vitest';
import { loadContent } from './load';

describe('loadContent', () => {
  it('strips the leading slash from glob keys and validates', () => {
    const result = loadContent({ '/content/unknown/x.json': {} });
    expect(result.errors).toHaveLength(1);
    expect(result.errors[0]?.path).toBe('content/unknown/x.json');
  });

  it('loads the bundled content without errors and with café lines', () => {
    const result = loadContent();
    expect(result.errors).toEqual([]);
    expect(result.content.lines.length).toBeGreaterThan(0);
  });
});
