import { describe, expect, it } from 'vitest';
import { STORAGE_PREFIX, clearAppData } from './clearAppData';

describe('clearAppData', () => {
  it('removes only keys owned by the app and reports how many', () => {
    localStorage.setItem(`${STORAGE_PREFIX}rounds`, '[]');
    localStorage.setItem(`${STORAGE_PREFIX}flags`, '[]');
    localStorage.setItem('someone-else', 'keep');

    expect(clearAppData(localStorage)).toBe(2);
    expect(localStorage.getItem('someone-else')).toBe('keep');
    expect(localStorage.length).toBe(1);
  });

  it('returns 0 when there is nothing to clear', () => {
    expect(clearAppData(localStorage)).toBe(0);
  });
});
