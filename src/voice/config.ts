// Voice agent configuration (Vapi). Set these in .env (local) and in EAS / Vercel environment variables.
// The PUBLIC key is safe in the app; the PRIVATE key is only used by scripts/vapi-setup.mjs on your laptop.
import type { LangInfo, T } from '../i18n';

export const VAPI_PUBLIC_KEY = process.env.EXPO_PUBLIC_VAPI_PUBLIC_KEY ?? '';
export const VAPI_ASSISTANT_ID = process.env.EXPO_PUBLIC_VAPI_ASSISTANT_ID ?? '';
export const voiceConfigured = () => !!(VAPI_PUBLIC_KEY && VAPI_ASSISTANT_ID);

/** Speech-recognition language per app language (Azure Speech via Vapi). Languages Azure lacks use the closest one. */
export const STT_LANG: Record<string, string> = {
  'en-IN': 'en-IN',
  'en-GB': 'en-GB',
  'en-US': 'en-US',
  'en-AU': 'en-AU',
  hi: 'hi-IN',
  bn: 'bn-IN',
  te: 'te-IN',
  mr: 'mr-IN',
  ta: 'ta-IN',
  ur: 'ur-IN',
  gu: 'gu-IN',
  kn: 'kn-IN',
  ml: 'ml-IN',
  or: 'hi-IN',
  pa: 'pa-IN',
  as: 'bn-IN',
  mai: 'hi-IN',
  ne: 'ne-NP',
  kok: 'mr-IN',
};

export function callOverrides(o: { lang: LangInfo; t: T; name: string; summary?: string; treatment?: string }) {
  return {
    firstMessage: o.t('v_first'),
    transcriber: { provider: 'azure', language: STT_LANG[o.lang.code] ?? 'en-IN' },
    variableValues: {
      userName: o.name || 'not given',
      language: o.lang.code.startsWith('en') ? `${o.lang.english}` : o.lang.english,
      recentSummary: o.summary || 'not shared',
      treatment: o.treatment || 'none stated',
    },
  };
}
