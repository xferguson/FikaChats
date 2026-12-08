import { describe, expect, it } from 'vitest';
import { INSTALL_DISMISSED_KEY, isIosSafari, selectInstallHint } from './install';
import { STORAGE_PREFIX } from '../storage/clearAppData';

const base = { standalone: false, ios: false, hasPrompt: false, dismissed: false };

describe('selectInstallHint', () => {
  it('offers the install button when a prompt was captured', () => {
    expect(selectInstallHint({ ...base, hasPrompt: true })).toBe('android');
  });
  it('shows the Share hint on iOS Safari', () => {
    expect(selectInstallHint({ ...base, ios: true })).toBe('ios');
  });
  it('shows nothing when already installed', () => {
    expect(selectInstallHint({ ...base, standalone: true, hasPrompt: true })).toBe('none');
    expect(selectInstallHint({ ...base, standalone: true, ios: true })).toBe('none');
  });
  it('shows nothing once dismissed', () => {
    expect(selectInstallHint({ ...base, ios: true, dismissed: true })).toBe('none');
    expect(selectInstallHint({ ...base, hasPrompt: true, dismissed: true })).toBe('none');
  });
  it('shows nothing on other browsers without a prompt', () => {
    expect(selectInstallHint(base)).toBe('none');
  });
});

describe('isIosSafari', () => {
  const safari =
    'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1';
  it('detects iPhone Safari', () => expect(isIosSafari(safari)).toBe(true));
  it('rejects Chrome on iOS', () => {
    expect(isIosSafari(safari.replace('Version/17.0', 'CriOS/120.0'))).toBe(false);
  });
  it('rejects Android Chrome', () => {
    expect(isIosSafari('Mozilla/5.0 (Linux; Android 14) Chrome/120 Mobile Safari/537.36')).toBe(
      false,
    );
  });
});

describe('storage key', () => {
  it('is app-prefixed so Clear data removes it', () => {
    expect(INSTALL_DISMISSED_KEY.startsWith(STORAGE_PREFIX)).toBe(true);
  });
});
