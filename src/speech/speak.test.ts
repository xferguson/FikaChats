import { afterEach, describe, expect, it, vi } from 'vitest';
import { chooseVoice, speak, SPEECH_LANG, SPEECH_RATE } from './speak';

const voice = (lang: string, name = lang) => ({ lang, name }) as SpeechSynthesisVoice;

describe('chooseVoice', () => {
  it('prefers sv-SE over sv-FI over others', () => {
    const voices = [voice('en-US'), voice('sv-FI'), voice('sv-SE')];
    expect(chooseVoice(voices, 'sv-SE')?.lang).toBe('sv-SE');
    expect(chooseVoice(voices.slice(0, 2), 'sv-SE')?.lang).toBe('sv-FI');
  });

  it('returns undefined when nothing matches', () => {
    expect(chooseVoice([voice('en-US'), voice('de-DE')], 'sv-SE')).toBeUndefined();
    expect(chooseVoice([], 'sv-SE')).toBeUndefined();
  });

  it('accepts underscore language tags', () => {
    expect(chooseVoice([voice('sv_SE')], 'sv-SE')?.lang).toBe('sv_SE');
  });
});

class FakeUtterance {
  lang = '';
  rate = 1;
  voice: unknown = null;
  onend: (() => void) | null = null;
  onerror: (() => void) | null = null;
  constructor(public text: string) {}
}

afterEach(() => vi.unstubAllGlobals());

describe('speak', () => {
  it('cancels, then speaks an sv-SE utterance', () => {
    vi.stubGlobal('SpeechSynthesisUtterance', FakeUtterance);
    const calls: string[] = [];
    const spoken: FakeUtterance[] = [];
    const synth = {
      cancel: () => calls.push('cancel'),
      speak: (u: FakeUtterance) => {
        calls.push('speak');
        spoken.push(u);
      },
      getVoices: () => [voice('sv-SE')],
    };
    expect(speak('Hej!', {}, synth as unknown as SpeechSynthesis)).toBe(true);
    expect(calls).toEqual(['cancel', 'speak']);
    expect(spoken[0]?.text).toBe('Hej!');
    expect(spoken[0]?.lang).toBe(SPEECH_LANG);
    expect(spoken[0]?.rate).toBe(SPEECH_RATE);
    expect((spoken[0]?.voice as SpeechSynthesisVoice).lang).toBe('sv-SE');
  });

  it('reports end and error through callbacks', () => {
    vi.stubGlobal('SpeechSynthesisUtterance', FakeUtterance);
    let utterance: FakeUtterance | undefined;
    const synth = {
      cancel: () => undefined,
      speak: (u: FakeUtterance) => {
        utterance = u;
      },
      getVoices: () => [],
    };
    const onEnd = vi.fn();
    const onError = vi.fn();
    speak('Hej', { onEnd, onError }, synth as unknown as SpeechSynthesis);
    expect(utterance?.voice).toBeNull();
    utterance?.onend?.();
    utterance?.onerror?.();
    expect(onEnd).toHaveBeenCalled();
    expect(onError).toHaveBeenCalled();
  });

  it('tolerates a missing API', () => {
    expect(speak('Hej', {}, undefined)).toBe(false);
  });

  it('tolerates a throwing API', () => {
    vi.stubGlobal('SpeechSynthesisUtterance', FakeUtterance);
    const onError = vi.fn();
    const synth = {
      cancel: () => undefined,
      speak: () => {
        throw new Error('boom');
      },
      getVoices: () => [],
    };
    expect(speak('Hej', { onError }, synth as unknown as SpeechSynthesis)).toBe(false);
    expect(onError).toHaveBeenCalled();
  });
});
