// All entries stay on this phone (AsyncStorage). Nothing is uploaded unless the user
// chooses to share a summary with the companion chat.
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Store } from './types';

const KEY = 'iraavya.store.v1';
const SETTINGS_KEY = 'iraavya.settings.v1';

export const emptyStore = (): Store => ({
  profile: { name: '', conditions: [], usualCycleDays: 28, usualPeriodDays: 5, meds: [], onboardedAt: null },
  logs: [],
  relief: [],
  checks: [],
});

export async function loadStore(): Promise<Store> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Store) : emptyStore();
  } catch {
    return emptyStore();
  }
}
export async function saveStore(s: Store) {
  try {
    await AsyncStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* keep working in memory */
  }
}
export async function wipeStore() {
  try {
    await AsyncStorage.multiRemove([KEY, SETTINGS_KEY]);
  } catch {
    /* ignore */
  }
}

export interface Settings {
  lang: string; // e.g. 'hi', 'en-GB'
  shareWithCompanion: boolean;
  speakReplies: boolean;
  dailyReminder: boolean;
}
export const defaultSettings = (lang = 'en-IN'): Settings => ({ lang, shareWithCompanion: false, speakReplies: true, dailyReminder: false });
export async function loadSettings(): Promise<Settings | null> {
  try {
    const raw = await AsyncStorage.getItem(SETTINGS_KEY);
    return raw ? (JSON.parse(raw) as Settings) : null;
  } catch {
    return null;
  }
}
export async function saveSettings(s: Settings) {
  try {
    await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(s));
  } catch {
    /* ignore */
  }
}

export { iso, parseISO, addDays, daysBetween, uid, nowTime } from './dates';
