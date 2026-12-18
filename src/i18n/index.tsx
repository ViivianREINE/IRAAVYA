import { createContext, useContext, type ReactNode } from 'react';
import en, { type Key, type Strings } from './en';
import { TRANSLATIONS } from './langs';

export interface LangInfo {
  code: string; // app code
  native: string; // name in its own script
  english: string;
  speech: string; // BCP-47 used for text-to-speech and speech-to-text
  speechFallback?: string; // used when the phone has no voice for `speech`
  rtl?: boolean;
  group: 'english' | 'indian';
}

export const LANGS: LangInfo[] = [
  { code: 'en-IN', native: 'English (India)', english: 'English, Indian accent', speech: 'en-IN', group: 'english' },
  { code: 'en-GB', native: 'English (UK)', english: 'English, British accent', speech: 'en-GB', group: 'english' },
  { code: 'en-US', native: 'English (US)', english: 'English, American accent', speech: 'en-US', group: 'english' },
  { code: 'en-AU', native: 'English (Australia)', english: 'English, Australian accent', speech: 'en-AU', group: 'english' },
  { code: 'hi', native: 'हिन्दी', english: 'Hindi', speech: 'hi-IN', group: 'indian' },
  { code: 'bn', native: 'বাংলা', english: 'Bengali', speech: 'bn-IN', group: 'indian' },
  { code: 'te', native: 'తెలుగు', english: 'Telugu', speech: 'te-IN', group: 'indian' },
  { code: 'mr', native: 'मराठी', english: 'Marathi', speech: 'mr-IN', group: 'indian' },
  { code: 'ta', native: 'தமிழ்', english: 'Tamil', speech: 'ta-IN', group: 'indian' },
  { code: 'ur', native: 'اردو', english: 'Urdu', speech: 'ur-IN', speechFallback: 'ur-PK', rtl: true, group: 'indian' },
  { code: 'gu', native: 'ગુજરાતી', english: 'Gujarati', speech: 'gu-IN', group: 'indian' },
  { code: 'kn', native: 'ಕನ್ನಡ', english: 'Kannada', speech: 'kn-IN', group: 'indian' },
  { code: 'ml', native: 'മലയാളം', english: 'Malayalam', speech: 'ml-IN', group: 'indian' },
  { code: 'or', native: 'ଓଡ଼ିଆ', english: 'Odia', speech: 'or-IN', speechFallback: 'hi-IN', group: 'indian' },
  { code: 'pa', native: 'ਪੰਜਾਬੀ', english: 'Punjabi', speech: 'pa-IN', group: 'indian' },
  { code: 'as', native: 'অসমীয়া', english: 'Assamese', speech: 'as-IN', speechFallback: 'bn-IN', group: 'indian' },
  { code: 'mai', native: 'मैथिली', english: 'Maithili', speech: 'mai-IN', speechFallback: 'hi-IN', group: 'indian' },
  { code: 'ne', native: 'नेपाली', english: 'Nepali', speech: 'ne-NP', speechFallback: 'hi-IN', group: 'indian' },
  { code: 'kok', native: 'कोंकणी', english: 'Konkani', speech: 'kok-IN', speechFallback: 'mr-IN', group: 'indian' },
];

// Spelling differences for American English; British, Australian and Indian English share the master file.
const EN_US: Partial<Strings> = {
  lb_bleed: en.lb_bleed.replace('anaemia', 'anemia'),
  heavy_count: en.heavy_count.replace('haemoglobin', 'hemoglobin'),
  s_diarrhoea: 'Loose stools',
  clot_large: 'Large clots (bigger than a quarter)',
};
const EN_AU: Partial<Strings> = { clot_large: 'Large clots (bigger than a 20-cent coin)' };
const EN_GB: Partial<Strings> = { clot_large: 'Large clots (bigger than a 10p coin)' };

export function langInfo(code: string): LangInfo {
  return LANGS.find((l) => l.code === code) ?? LANGS[0];
}

export function makeT(code: string) {
  const table: Partial<Strings> =
    code === 'en-US' ? EN_US : code === 'en-AU' ? EN_AU : code === 'en-GB' ? EN_GB : code.startsWith('en') ? {} : (TRANSLATIONS[code] ?? {});
  return (key: Key | string, vars?: Record<string, string | number>) => {
    let s: string = (table as Record<string, string>)[key] ?? (en as Record<string, string>)[key] ?? String(key);
    if (vars) for (const [k, v] of Object.entries(vars)) s = s.split(`{${k}}`).join(String(v));
    return s;
  };
}

export type T = ReturnType<typeof makeT>;

/** Locale for dates (Intl). Falls back gracefully on phones without full ICU. */
export function dateLocale(code: string) {
  if (code.startsWith('en')) return code;
  return `${code}-IN`;
}

export function fmtDate(code: string, isoDate: string, opts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short' }) {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  try {
    return dt.toLocaleDateString(dateLocale(code), opts);
  } catch {
    return dt.toLocaleDateString('en-IN', opts);
  }
}

const Ctx = createContext<{ t: T; lang: LangInfo }>({ t: makeT('en-IN'), lang: LANGS[0] });
export function I18nProvider({ code, children }: { code: string; children: ReactNode }) {
  return <Ctx.Provider value={{ t: makeT(code), lang: langInfo(code) }}>{children}</Ctx.Provider>;
}
export const useT = () => useContext(Ctx);

/** Guess the best app language from the phone's locale. */
export function guessLang(tag: string | undefined | null): string {
  if (!tag) return 'en-IN';
  const t = tag.replace('_', '-');
  const exact = LANGS.find((l) => l.code.toLowerCase() === t.toLowerCase());
  if (exact) return exact.code;
  const base = t.split('-')[0].toLowerCase();
  if (base === 'en') return 'en-IN';
  return LANGS.find((l) => l.code === base)?.code ?? 'en-IN';
}
