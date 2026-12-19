// Voice in and out.
// Out: expo-speech, choosing a voice that matches the chosen language and accent (en-IN, en-GB, en-US, en-AU, hi-IN…).
// In: expo-speech-recognition (Android's on-device / Google recogniser; Web Speech API in browsers).
import { useEffect, useRef } from 'react';
import * as Speech from 'expo-speech';
import type { LangInfo } from '../i18n';

// Speech recognition is a native module that is NOT inside Expo Go.
// Load it optionally: in Expo Go voice input is simply unavailable and the rest of the app still runs;
// in a development build or the real APK/AAB it works normally.
type SRModule = {
  isRecognitionAvailable(): boolean;
  requestPermissionsAsync(): Promise<{ granted: boolean }>;
  start(opts: Record<string, unknown>): void;
  stop(): void;
  addListener(event: string, fn: (e: any) => void): { remove(): void };
};
let SR: SRModule | null = null;
try {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  SR = require('expo-speech-recognition').ExpoSpeechRecognitionModule ?? null;
} catch {
  SR = null;
}

export type VoiceResult = { transcript: string; isFinal: boolean };

/** Listen for recognition results; no-op when the module is missing (Expo Go). */
export function useVoiceEvents(onResult: (r: VoiceResult) => void, onStop: () => void) {
  const res = useRef(onResult);
  const stop = useRef(onStop);
  res.current = onResult;
  stop.current = onStop;
  useEffect(() => {
    if (!SR) return;
    const subs = [
      SR.addListener('result', (e: any) => res.current({ transcript: e?.results?.[0]?.transcript ?? '', isFinal: !!e?.isFinal })),
      SR.addListener('end', () => stop.current()),
      SR.addListener('error', () => stop.current()),
    ];
    return () => subs.forEach((s) => s.remove());
  }, []);
}

let voiceCache: Speech.Voice[] | null = null;

async function voices() {
  if (voiceCache) return voiceCache;
  try {
    voiceCache = await Speech.getAvailableVoicesAsync();
  } catch {
    voiceCache = [];
  }
  return voiceCache;
}

/** Pick the best installed voice for a BCP-47 tag; prefers enhanced/network quality and female voices when named. */
async function pickVoice(tag: string) {
  const all = await voices();
  const norm = (s: string) => s.toLowerCase().replace('_', '-');
  const want = norm(tag);
  const matches = all.filter((v) => norm(v.language) === want || norm(v.language).startsWith(want));
  if (!matches.length) return undefined;
  const score = (v: Speech.Voice) =>
    (v.quality === Speech.VoiceQuality.Enhanced ? 4 : 0) + (/female|#female|-f-|fem/i.test(v.identifier + v.name) ? 2 : 0) + (/network/i.test(v.identifier) ? 1 : 0);
  return matches.sort((a, b) => score(b) - score(a))[0];
}

export async function hasVoiceFor(tag: string) {
  return !!(await pickVoice(tag));
}

export async function speak(text: string, lang: LangInfo, opts: { onDone?: () => void } = {}) {
  Speech.stop();
  let tag = lang.speech;
  let v = await pickVoice(tag);
  if (!v && lang.speechFallback) {
    tag = lang.speechFallback;
    v = await pickVoice(tag);
  }
  const clean = text.replace(/[*_#>`]/g, '').replace(/\s+/g, ' ').trim();
  Speech.speak(clean, {
    language: tag,
    voice: v?.identifier,
    rate: 0.95,
    pitch: 1.05,
    onDone: opts.onDone,
    onStopped: opts.onDone,
    onError: opts.onDone,
  });
}

export function stopSpeaking() {
  Speech.stop();
}

export async function canListen() {
  try {
    return !!SR && SR.isRecognitionAvailable();
  } catch {
    return false;
  }
}

export async function startListening(lang: LangInfo): Promise<'ok' | 'denied' | 'unavailable'> {
  try {
    if (!SR || !SR.isRecognitionAvailable()) return 'unavailable';
    const perm = await SR.requestPermissionsAsync();
    if (!perm.granted) return 'denied';
    SR.start({
      lang: lang.speech,
      interimResults: true,
      continuous: false,
      addsPunctuation: true,
      androidIntentOptions: { EXTRA_LANGUAGE_MODEL: 'free_form' },
    });
    return 'ok';
  } catch {
    return 'unavailable';
  }
}

export function stopListening() {
  try {
    SR?.stop();
  } catch {
    /* ignore */
  }
}

/** Pull simple log values out of a spoken sentence (English, Hindi and common Indian words). */
export function parseSpokenLog(text: string) {
  const s = ` ${text.toLowerCase()} `;
  const words: Record<string, number> = {
    zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
    शून्य: 0, एक: 1, दो: 2, तीन: 3, चार: 4, पांच: 5, पाँच: 5, छह: 6, छः: 6, सात: 7, आठ: 8, नौ: 9, दस: 10,
  };
  let pain: number | null = null;
  const m = s.match(/(?:pain|दर्द|ব্যথা|నొప్పి|वेदना|வலி|દુખાવો|ನೋವು|വേദന|ਦਰਦ)\D{0,12}(\d{1,2})/);
  if (m) pain = Math.min(10, +m[1]);
  if (pain === null) {
    for (const [w, n] of Object.entries(words)) {
      if (new RegExp(`(pain|दर्द)\\s*(is|है)?\\s*${w}\\b`).test(s)) pain = n;
    }
  }
  if (pain === null) {
    const d = s.match(/\b(\d{1,2})\s*(\/|out of|में से)\s*10/);
    if (d) pain = Math.min(10, +d[1]);
  }
  const heavy = /(heavy|flood|soak|भारी|ज़्यादा ब्लीडिंग|बहुत खून)/.test(s);
  const period = heavy || /(period|bleed|flow|पीरियड|माहवारी|खून|ब्लीडिंग|मासिक)/.test(s);
  const spotting = /(spot|धब्बे)/.test(s);
  const symptoms: string[] = [];
  const map: [RegExp, string][] = [
    [/(bloat|फूल)/, 'bloating'],
    [/(tired|fatigue|थक)/, 'fatigue'],
    [/(nause|vomit|मिचला|उल्टी)/, 'nausea'],
    [/(headache|सिरदर्द|सिर दर्द)/, 'headache'],
    [/(acne|pimple|मुँहासे|मुहांसे)/, 'acne'],
    [/(crav|मीठ)/, 'cravings'],
  ];
  for (const [re, k] of map) if (re.test(s)) symptoms.push(k);
  const cramps = /(cramp|ऐंठन|मरोड़)/.test(s);
  let mood: number | null = null;
  if (/(very low|terrible|बहुत उदास|बहुत बुरा)/.test(s)) mood = 1;
  else if (/(sad|low|down|उदास|बुरा)/.test(s)) mood = 2;
  else if (/(okay|fine|ठीक)/.test(s)) mood = 3;
  else if (/(very good|great|बहुत अच्छा)/.test(s)) mood = 5;
  else if (/(good|happy|अच्छा|खुश)/.test(s)) mood = 4;
  return { pain, bleeding: spotting ? ('spotting' as const) : period ? ('period' as const) : null, heavy, cramps, symptoms, mood };
}
