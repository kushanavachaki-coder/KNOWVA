/**
 * Cross-platform Web Speech API helper for Knowva.
 *
 * Windows Edge prefers Microsoft's English neural voices (including Emma).
 * Other browsers prefer Google/natural English voices when available and
 * otherwise let the browser choose using the utterance language.
 */

let speechGeneration = 0;
let unlockInstalled = false;

const isWindowsEdge = (): boolean => {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  return /Windows/i.test(ua) && /Edg\\//i.test(ua) && !/EdgA|EdgiOS/i.test(ua);
};

const getSynthesis = (): SpeechSynthesis | null => {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  return window.speechSynthesis;
};

/**
 * Best-effort preparation only. Do not enqueue a silent utterance here:
 * mobile browsers can treat it as speech and it may interfere with playback.
 * Actual speech is started synchronously by the user's Speak-button gesture.
 */
export const installSpeechSynthesisUnlock = (): void => {
  if (typeof window === 'undefined' || unlockInstalled || !getSynthesis()) return;
  unlockInstalled = true;

  const unlock = (event: Event) => {
    if (event.isTrusted === false) return;
    const synthesis = getSynthesis();
    if (!synthesis) return;

    window.removeEventListener('pointerdown', unlock, true);
    window.removeEventListener('touchend', unlock, true);
    window.removeEventListener('keydown', unlock, true);

    try {
      synthesis.resume();
    } catch (error) {
      console.debug('[TTS] Browser speech preparation was unavailable:', error);
    }
  };

  window.addEventListener('pointerdown', unlock, { capture: true, passive: true });
  window.addEventListener('touchend', unlock, { capture: true, passive: true });
  window.addEventListener('keydown', unlock, { capture: true });
};

const isEnglishVoice = (voice: SpeechSynthesisVoice): boolean =>
  /^en(?:-|$)/i.test(voice.lang || '');

const chooseEnglishVoice = (voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | null => {
  const englishVoices = voices.filter(isEnglishVoice);
  if (!englishVoices.length) return null;

  if (isWindowsEdge()) {
    const microsoftVoices = englishVoices.filter((voice) => /microsoft/i.test(voice.name));
    const emma = microsoftVoices.find((voice) =>
      /emma/i.test(voice.name) &&
      /^en-us$/i.test(voice.lang)
    );
    if (emma) return emma;

    const microsoftNatural = microsoftVoices.find((voice) =>
      /natural|online|neural/i.test(voice.name)
    );
    if (microsoftNatural) return microsoftNatural;

    const microsoftUs = microsoftVoices.find((voice) => /^en-us$/i.test(voice.lang));
    if (microsoftUs) return microsoftUs;
    if (microsoftVoices.length) return microsoftVoices[0];
  }

  // Prefer Google voices first, then voices explicitly labelled natural,
  // neural, online or enhanced; prefer US English when quality is comparable.
  const score = (voice: SpeechSynthesisVoice): number => {
    let value = 0;
    if (/google/i.test(voice.name)) value += 100;
    if (/natural|neural|online|enhanced|premium/i.test(voice.name)) value += 60;
    if (/^en-us$/i.test(voice.lang)) value += 20;
    else if (/^en-gb$/i.test(voice.lang)) value += 15;
    if (voice.localService === false) value += 5;
    if (voice.default) value += 2;
    return value;
  };

  return englishVoices.slice().sort((a, b) => score(b) - score(a))[0] || null;
};

export const cancelSpeech = (): void => {
  speechGeneration += 1;
  const synthesis = getSynthesis();
  synthesis?.cancel();
};

export interface SpeakOptions {
  lang?: string;
  rate?: number;
  pitch?: number;
  volume?: number;
  onStart?: () => void;
}

/**
 * Starts speech immediately without awaiting voiceschanged. This is important
 * on Android/iOS, where awaiting an asynchronous voice list can lose the
 * transient user activation from the Speak button. If voices are not ready,
 * leave utterance.voice unset and let the browser use utterance.lang.
 */
export const speakWithBestAvailableVoice = (
  text: string,
  options: SpeakOptions = {},
): Promise<boolean> => {
  const cleanText = text?.trim();
  const synthesis = getSynthesis();
  if (!cleanText || !synthesis || typeof SpeechSynthesisUtterance === 'undefined') {
    return Promise.resolve(false);
  }

  synthesis.cancel();
  const requestGeneration = ++speechGeneration;

  const utterance = new SpeechSynthesisUtterance(cleanText);
  const lang = options.lang || 'en-US';
  utterance.lang = lang;
  utterance.rate = options.rate ?? 0.96;
  utterance.pitch = options.pitch ?? 1;
  utterance.volume = options.volume ?? 1;

  // getVoices() is synchronous. Never wait for voiceschanged before speak().
  const selectedVoice = chooseEnglishVoice(synthesis.getVoices());
  if (selectedVoice && /^en(?:-|$)/i.test(lang)) {
    utterance.voice = selectedVoice;
  }

  return new Promise<boolean>((resolve) => {
    let settled = false;
    const finish = (success: boolean) => {
      if (settled) return;
      settled = true;
      resolve(success);
    };

    utterance.onstart = () => {
      if (requestGeneration === speechGeneration) options.onStart?.();
    };
    utterance.onend = () => finish(requestGeneration === speechGeneration);
    utterance.onerror = (event) => {
      if (event.error !== 'canceled' && event.error !== 'interrupted') {
        console.warn('[TTS] Speech synthesis failed:', event.error);
      }
      finish(false);
    };

    try {
      // Calling speak synchronously is deliberate: preserve the tap gesture.
      synthesis.resume();
      synthesis.speak(utterance);
    } catch (error) {
      console.warn('[TTS] Could not start speech synthesis:', error);
      finish(false);
    }
  });
};
