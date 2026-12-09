import { describe, expect, it } from 'vitest';
import type { RoundResult } from '../engine/types';
import { STORAGE_PREFIX } from './clearAppData';
import { createProgressStore, migrate, type Migrations } from './progressStore';
import type { FlaggedInput } from './types';

const makeStorage = (opts: { throwOnSet?: Error } = {}): Storage => {
  const map = new Map<string, string>();
  return {
    get length() {
      return map.size;
    },
    key: (i: number) => Array.from(map.keys())[i] ?? null,
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => {
      if (opts.throwOnSet) throw opts.throwOnSet;
      map.set(k, v);
    },
    removeItem: (k: string) => {
      map.delete(k);
    },
    clear: () => map.clear(),
  };
};

const result = (seed: string): RoundResult => ({
  scenarioId: 's1',
  seed,
  taskCompleted: true,
  errors: [{ type: 'gender', word: 'w' }],
  stars: 2,
  completedAt: '2026-01-01T00:00:00.000Z',
});
const flag = (text: string): FlaggedInput => ({
  text,
  scenarioId: 's1',
  beat: 'order',
  seed: 'K7Q2',
  flaggedAt: '2026-01-01T00:00:00.000Z',
});

describe('progress store', () => {
  it('round-trips results and flags', () => {
    const store = createProgressStore(makeStorage());
    expect(store.loadResults()).toEqual([]);
    expect(store.saveResult(result('A')).ok).toBe(true);
    store.saveResult(result('B'));
    expect(store.loadResults()).toEqual([result('A'), result('B')]);
    store.saveFlag(flag('x'));
    expect(store.loadFlags()).toEqual([flag('x')]);
  });

  it('uses prefixed keys and a versioned wrapper', () => {
    const storage = makeStorage();
    createProgressStore(storage).saveResult(result('A'));
    const key = storage.key(0) ?? '';
    expect(key.startsWith(STORAGE_PREFIX)).toBe(true);
    expect(JSON.parse(storage.getItem(key) ?? '')).toEqual({ version: 1, data: [result('A')] });
  });

  it('returns [] on corrupt JSON and backs the value up', () => {
    const storage = makeStorage();
    createProgressStore(storage).saveResult(result('A'));
    const key = storage.key(0) ?? '';
    storage.setItem(key, '{not json');
    const store = createProgressStore(storage);
    expect(store.loadResults()).toEqual([]);
    expect(storage.getItem(`${key}:corrupt`)).toBe('{not json');
  });

  it('returns [] on wrong shape', () => {
    const storage = makeStorage();
    const store = createProgressStore(storage);
    store.saveFlag(flag('x'));
    const key = storage.key(0) ?? '';
    storage.setItem(key, JSON.stringify({ version: 1, data: [{ nope: 1 }] }));
    expect(store.loadFlags()).toEqual([]);
    expect(storage.getItem(`${key}:corrupt`)).not.toBeNull();
  });

  it('reports quota errors through a Result', () => {
    const err = new DOMException('full', 'QuotaExceededError');
    const store = createProgressStore(makeStorage({ throwOnSet: err }));
    const r = store.saveResult(result('A'));
    expect(r.ok).toBe(false);
    expect(store.saveFlag(flag('x')).ok).toBe(false);
  });
});

describe('migrate', () => {
  const migrations: Migrations = { 0: (d) => ({ items: d }) };
  it('applies migrations in order', () => {
    expect(migrate({ a: 1 }, 0, 1, migrations)).toEqual({ ok: true, data: { items: { a: 1 } } });
  });
  it('is identity when versions match', () => {
    expect(migrate(5, 1, 1, migrations)).toEqual({ ok: true, data: 5 });
  });
  it('fails when a step is missing or version is newer', () => {
    expect(migrate(1, 1, 2, migrations).ok).toBe(false);
    expect(migrate(1, 3, 1, migrations).ok).toBe(false);
  });

  it('round-trips miss log entries and drops corrupt ones', () => {
    const storage = makeStorage();
    const store = createProgressStore(storage);
    const miss = {
      text: 'qwxzy',
      scenarioId: 'cafe',
      beat: 'order',
      seed: 'K7Q2',
      missedAt: '2026-01-01T00:00:00.000Z',
    };
    expect(store.loadMisses()).toEqual([]);
    expect(store.saveMiss(miss)).toEqual({ ok: true });
    expect(store.loadMisses()).toEqual([miss]);
    const key = storage.key(0) ?? '';
    storage.setItem(key, JSON.stringify({ version: 1, data: [{ nope: 1 }] }));
    expect(createProgressStore(storage).loadMisses()).toEqual([]);
  });

  describe('settings', () => {
    it('defaults play buttons on, round-trips, and survives corrupt data', () => {
      const storage = makeStorage();
      const store = createProgressStore(storage);
      expect(store.loadShowPlayButtons()).toBe(true);
      expect(store.saveShowPlayButtons(false).ok).toBe(true);
      expect(createProgressStore(storage).loadShowPlayButtons()).toBe(false);
      storage.setItem('fikachats:settings', '{nope');
      expect(createProgressStore(storage).loadShowPlayButtons()).toBe(true);
    });
  });
});
