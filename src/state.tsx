import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import * as Localization from 'expo-localization';
import type { DayLog, MindCheck, ReliefEvent, Store } from './lib/types';
import { defaultSettings, emptyStore, loadSettings, loadStore, saveSettings, saveStore, wipeStore, type Settings } from './lib/db';
import { demoStore } from './lib/demo';
import { guessLang, I18nProvider } from './i18n';

interface Ctx {
  ready: boolean;
  store: Store;
  settings: Settings;
  hasChosenLang: boolean;
  update: (s: Store) => void;
  saveLog: (l: DayLog) => void;
  saveRelief: (r: ReliefEvent) => void;
  addCheck: (c: MindCheck) => void;
  setSettings: (s: Partial<Settings>) => void;
  loadDemo: () => void;
  reset: () => void;
}

const AppCtx = createContext<Ctx | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [store, setStore] = useState<Store>(emptyStore());
  const [settings, setSettingsState] = useState<Settings>(defaultSettings());
  const [hasChosenLang, setChosen] = useState(false);

  useEffect(() => {
    (async () => {
      const [s, st] = await Promise.all([loadStore(), loadSettings()]);
      setStore(s);
      if (st) {
        setSettingsState(st);
        setChosen(true);
      } else {
        const tag = Localization.getLocales?.()[0]?.languageTag;
        setSettingsState(defaultSettings(guessLang(tag)));
      }
      setReady(true);
    })();
  }, []);

  const update = useCallback((s: Store) => {
    setStore(s);
    saveStore(s);
  }, []);

  const setSettings = useCallback((p: Partial<Settings>) => {
    setSettingsState((cur) => {
      const next = { ...cur, ...p };
      saveSettings(next);
      return next;
    });
    setChosen(true);
  }, []);

  const value: Ctx = {
    ready,
    store,
    settings,
    hasChosenLang,
    update,
    setSettings,
    saveLog: (l) => update({ ...store, logs: [...store.logs.filter((x) => x.date !== l.date), l].sort((a, b) => a.date.localeCompare(b.date)) }),
    saveRelief: (r) => update({ ...store, relief: [...store.relief.filter((x) => x.id !== r.id), r] }),
    addCheck: (c) => update({ ...store, checks: [...store.checks, c] }),
    loadDemo: () => update(demoStore()),
    reset: () => {
      wipeStore();
      setStore(emptyStore());
      setChosen(false);
    },
  };

  return (
    <AppCtx.Provider value={value}>
      <I18nProvider code={settings.lang}>{children}</I18nProvider>
    </AppCtx.Provider>
  );
}

export function useApp() {
  const c = useContext(AppCtx);
  if (!c) throw new Error('useApp outside AppProvider');
  return c;
}
