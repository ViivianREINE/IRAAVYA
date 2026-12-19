// Actions the voice agent can take in the app while the person just talks ("my pain is 7 today",
// "I started Visanne last month", "I used a hot water bag"). Vapi sends these as client-side tool calls;
// everything is saved on the phone only. Tool schemas live in scripts/vapi-setup.mjs.
import type { Condition, DayLog, ReliefMethod, Store, Suppressing, Symptom } from '../lib/types';
import { emptyLog, RELIEF_METHODS, SUPPRESSING, SYMPTOMS } from '../lib/types';
import { addDays, iso, nowTime, uid } from '../lib/dates';

const ALL_SYMPTOMS = new Set<string>([...SYMPTOMS.common, ...SYMPTOMS.endo, ...SYMPTOMS.pcos]);
const CONDS: Condition[] = ['endo', 'adeno', 'pcos', 'pcod', 'suspected', 'unsure'];
const num = (v: unknown, lo: number, hi: number) => {
  const n = typeof v === 'string' ? parseFloat(v) : typeof v === 'number' ? v : NaN;
  return Number.isFinite(n) ? Math.min(hi, Math.max(lo, Math.round(n))) : null;
};

export interface ToolOutcome {
  store: Store;
  note: string; // what happened, for the assistant's context (English)
  route?: string; // a screen to open
}

export function applyTool(store: Store, name: string, args: Record<string, unknown>, today = iso()): ToolOutcome | null {
  switch (name) {
    case 'log_today': {
      const cur: DayLog = store.logs.find((l) => l.date === today) ?? emptyLog(today);
      const next: DayLog = { ...cur };
      const done: string[] = [];
      const pain = num(args.pain, 0, 10);
      if (pain !== null) (next.pain = pain), done.push(`pain ${pain}/10`);
      const b = String(args.bleeding ?? '');
      if (b === 'none' || b === 'spotting' || b === 'period') (next.bleeding = b), done.push(`bleeding ${b}`);
      if (b === 'heavy') {
        next.bleeding = 'period';
        next.flow = { ...next.flow, padSoaked: next.flow.padSoaked + 1 };
        done.push('heavy bleeding');
      }
      const mood = num(args.mood, 1, 5);
      if (mood !== null) (next.mood = mood), done.push(`mood ${mood}/5`);
      const energy = num(args.energy, 1, 5);
      if (energy !== null) (next.energy = energy), done.push(`energy ${energy}/5`);
      const sleep = num(args.sleep_hours, 0, 16);
      if (sleep !== null) (next.sleepHours = sleep), done.push(`sleep ${sleep}h`);
      if (Array.isArray(args.symptoms)) {
        const add = args.symptoms.map(String).filter((s) => ALL_SYMPTOMS.has(s)) as Symptom[];
        next.symptoms = [...new Set([...next.symptoms, ...add])];
        if (add.length) done.push(`symptoms ${add.join(', ')}`);
      }
      if (args.cramps === true && !next.painTypes.includes('cramping')) next.painTypes = [...next.painTypes, 'cramping'];
      if (typeof args.note === 'string' && args.note.trim()) next.note = [next.note, args.note.trim()].filter(Boolean).join(' · ').slice(0, 500);
      if (!done.length && !args.note) return null;
      const logs = [...store.logs.filter((l) => l.date !== today), next].sort((a, c) => a.date.localeCompare(c.date));
      return { store: { ...store, logs }, note: `Saved in today's log: ${done.join(', ') || 'note'}.` };
    }
    case 'log_relief': {
      const method = (RELIEF_METHODS as readonly string[]).includes(String(args.method)) ? (String(args.method) as ReliefMethod) : 'other';
      const before = num(args.pain_before, 0, 10);
      if (before === null) return null;
      const ev = { id: uid(), date: today, time: nowTime(), method, detail: String(args.detail ?? '').slice(0, 80), painBefore: before, painAfter: null };
      return { store: { ...store, relief: [...store.relief, ev] }, note: `Saved relief: ${method}, pain before ${before}. The app will ask about pain again in 45 minutes.` };
    }
    case 'set_periods_status': {
      const mode = String(args.mode);
      if (mode !== 'cycle' && mode !== 'suppressed' && mode !== 'irregular') return null;
      const ago = num(args.started_days_ago, 0, 3650) ?? 30;
      const kind = (SUPPRESSING as readonly string[]).includes(String(args.treatment)) ? (String(args.treatment) as Suppressing) : 'other';
      const profile = { ...store.profile, cycleMode: mode, treatment: mode === 'suppressed' ? { kind, startDate: addDays(today, -ago) } : null } as Store['profile'];
      return { store: { ...store, profile }, note: mode === 'suppressed' ? `Switched the app to treatment mode (${kind}). Period predictions are off.` : `Periods set to ${mode}.` };
    }
    case 'update_profile': {
      const p = { ...store.profile };
      const done: string[] = [];
      if (typeof args.name === 'string' && args.name.trim()) (p.name = args.name.trim().slice(0, 40)), done.push('name');
      if (Array.isArray(args.conditions)) {
        const c = args.conditions.map(String).filter((x) => (CONDS as string[]).includes(x)) as Condition[];
        if (c.length) (p.conditions = [...new Set([...p.conditions, ...c])]), done.push(`conditions ${c.join(', ')}`);
      }
      const cl = num(args.usual_cycle_days, 18, 90);
      if (cl !== null) (p.usualCycleDays = cl), done.push(`cycle ${cl} days`);
      const pl = num(args.usual_period_days, 1, 14);
      if (pl !== null) (p.usualPeriodDays = pl), done.push(`period ${pl} days`);
      if (typeof args.period_started_days_ago !== 'undefined') {
        const ago = num(args.period_started_days_ago, 0, 120);
        if (ago !== null) {
          const start = addDays(today, -ago);
          const extra: DayLog[] = [];
          for (let i = 0; i < p.usualPeriodDays && addDays(start, i) <= today; i++) {
            const d = addDays(start, i);
            const ex = store.logs.find((l) => l.date === d) ?? emptyLog(d);
            extra.push({ ...ex, bleeding: ex.bleeding === 'none' ? 'period' : ex.bleeding });
          }
          const logs = [...store.logs.filter((l) => !extra.some((e) => e.date === l.date)), ...extra].sort((a, c) => a.date.localeCompare(c.date));
          return { store: { ...store, profile: p, logs }, note: `Updated profile (${[...done, `last period started ${ago} days ago`].join(', ')}).` };
        }
      }
      if (!done.length) return null;
      return { store: { ...store, profile: p }, note: `Updated profile: ${done.join(', ')}.` };
    }
    case 'open_screen': {
      const map: Record<string, string> = { breathing: '/calm', report: '/report', checkin: '/checkin', log: '/log', insights: '/insights', settings: '/settings', devices: '/devices' };
      const route = map[String(args.screen)];
      return route ? { store, note: `Opened ${String(args.screen)} on the phone.`, route } : null;
    }
  }
  return null;
}
