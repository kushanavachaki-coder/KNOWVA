/**
 * Cross-platform Web Speech API helper for Knowva.
 *
 * Windows Edge prefers Microsoft's English neural voices (including Emma).
 * Other browsers prefer Google/natural English voices when available and
 * otherwise let the browser choose using the utterance language.
 */

let speechGeneration = 0;
let unlockInstalled = false;
let unlocked = false;

const isWindowsEdge = (): boolean => {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  return /Windows/i.test(ua) && /Edg\//i.test(ua) && !/EdgA|EdgiOS/i.test(ua);
};

const getSynthesis = (): SpeechSynthesis | null => {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  return window.speechSynthesis;
};

/**
 * A silent utterance on the first real user gesture primes browsers that
 * gate speech synthesis behind user activation. This is best-effort only:
 * browsers may still require the actual speak action to follow a gesture.
 */
export const installSpeechSynthesisUnlock = (): void => {
  if (typeof window === 'undefined' || unlockInstalled || !getSynthesis()) return;
  unlockInstalled = true;

  const unlock = (event: Event) => {
    if (event.isTrusted === false || unlocked) return;
    const synthesis = getSynthesis();
    if (!synthesis) return;

    unlocked = true;
    window.removeEventListener('pointerdown', unlock, true);
    window.removeEventListener('touchend', unlock, true);
    window.removeEventListener('keydown', unlock, true);

    try {
      const silentUtterance = new SpeechSynthesisUtterance(' ');
      silentUtterance.lang = 'en-US';
      silentUtterance.volume = 0;
      silentUtterance.rate = 10;
      synthesis.speak(silentUtterance);
    } catch (error) {
      // Unlock is an enhancement; normal user-initiated speech can still work.
      console.debug('[TTS] Browser speech unlock was unavailable:', error);
    }
  };

  window.addEventListener('pointerdown', unlock, { capture: true, passive: true });
  window.addEventListener('touchend', unlock, { capture: true, passive: true });
  window.addEventListener('keydown', unlock, { capture: true });
};

const loadVoices = async (synthesis: SpeechSynthesis): Promise<SpeechSynthesisVoice[]> => {
  let voices = synthesis.getVoices();
  if (voices.length > 0) return voices;

  // Chrome and some mobile browsers populate the list asynchronously.
  await new Promise<void>((resolve) => {
    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      synthesis.removeEventListener?.('voiceschanged', finish);
      window.clearTimeout(timeout);
      resolve();
    };
    const timeout = window.setTimeout(finish, 700);
    synthesis.addEventListener?.('voiceschanged', finish, { once: true });
  });

  voices = synthesis.getVoices();
  return voices;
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
      /^en-us$/i.test(voice.lang) &&
      /online.*natural|natural.*online/i.test(voice.name)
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
  getSynthesis()?.cancel();
};

export interface SpeakOptions {
  lang?: string;
  rate?: number;
  pitch?: number;
  volume?: number;
  onStart?: () => void;
}

/**
 * Speaks one utterance, replacing any previous speech. If no voices are
 * currently exposed, voice remains unset and lang guides browser selection.
 */
export const speakWithBestAvailableVoice = async (
  text: string,
  options: SpeakOptions = {},
): Promise<boolean> => {
  const cleanText = text?.trim();
  const synthesis = getSynthesis();
  if (!cleanText || !synthesis || typeof SpeechSynthesisUtterance === 'undefined') return false;

  synthesis.cancel();
  const requestGeneration = ++speechGeneration;
  const lang = options.lang || 'en-US';
  const voices = await loadVoices(synthesis);

  // A newer speak/cancel request arrived while the voice list was loading.
  if (requestGeneration !== speechGeneration) return false;

  const utterance = new SpeechSynthesisUtterance(cleanText);
  utterance.lang = lang;
  utterance.rate = options.rate ?? 0.96;
  utterance.pitch = options.pitch ?? 1;
  utterance.volume = options.volume ?? 1;

  const selectedVoice = chooseEnglishVoice(voices);
  if (selectedVoice && /^en(?:-|$)/i.test(lang)) {
    utterance.voice = selectedVoice;
  }
  // If getVoices() is empty (or no English voice is available), deliberately
  // leave utterance.voice unset and let the browser use utterance.lang.

  return new Promise<boolean>((resolve) => {
    let settled = false;
    const finish = (success: boolean) => {
      if (settled) return;
      settled = true;
      resolve(success);
    };

    utterance.onstart = () => options.onStart?.();
    utterance.onend = () => finish(true);
    utterance.onerror = (event) => {
      if (event.error !== 'canceled' && event.error !== 'interrupted') {
        console.warn('[TTS] Speech synthesis failed:', event.error);
      }
      finish(false);
    };

    try {
      synthesis.speak(utterance);
    } catch (error) {
      console.warn('[TTS] Could not start speech synthesis:', error);
      finish(false);
    }
  });
};
