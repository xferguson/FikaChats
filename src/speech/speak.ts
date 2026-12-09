/**
 * Text-to-speech adapter over the browser's `speechSynthesis` (imperative shell, like `src/pwa`).
 * Fails quietly: a missing API, missing Swedish voice or a throwing engine never crashes the app.
 */

export const SPEECH_LANG = 'sv-SE';
/** Slightly slower than normal so learners can follow. */
export const SPEECH_RATE = 0.9;

const norm = (lang: string): string => lang.replace('_', '-').toLowerCase();

/** Pure: exact language match, then any voice of the same primary language, else undefined. */
export const chooseVoice = (
  voices: readonly SpeechSynthesisVoice[],
  lang: string,
): SpeechSynthesisVoice | undefined => {
  const wanted = norm(lang);
  const primary = wanted.split('-')[0] ?? wanted;
  return (
    voices.find((v) => norm(v.lang) === wanted) ??
    voices.find((v) => (norm(v.lang).split('-')[0] ?? '') === primary)
  );
};

export interface SpeakCallbacks {
  readonly onEnd?: () => void;
  readonly onError?: () => void;
}

const defaultSynth = (): SpeechSynthesis | undefined =>
  typeof speechSynthesis === 'undefined' ? undefined : speechSynthesis;

/** True when this device exposes the speech API at all. */
export const speechSupported = (): boolean => defaultSynth() !== undefined;

/** Cancel current speech and speak `text`. Returns false when speech could not start. */
export const speak = (
  text: string,
  callbacks: SpeakCallbacks = {},
  synth: SpeechSynthesis | undefined = defaultSynth(),
): boolean => {
  if (!synth || typeof SpeechSynthesisUtterance === 'undefined') return false;
  try {
    synth.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = SPEECH_LANG;
    utterance.rate = SPEECH_RATE;
    const voice = chooseVoice(synth.getVoices(), SPEECH_LANG);
    if (voice) utterance.voice = voice;
    utterance.onend = () => callbacks.onEnd?.();
    utterance.onerror = () => callbacks.onError?.();
    synth.speak(utterance);
    return true;
  } catch {
    callbacks.onError?.();
    return false;
  }
};

/** Stop any speech in progress; safe without the API. */
export const stopSpeaking = (synth: SpeechSynthesis | undefined = defaultSynth()): void => {
  try {
    synth?.cancel();
  } catch {
    /* quiet */
  }
};
