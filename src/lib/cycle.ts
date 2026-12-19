// Cycle maths. Predictions are shown as a range, not one date, because cycles in PCOS and
// endometriosis often vary. When cycles vary a lot, the app says so instead of pretending.
import type { Suppressing, DayLog, FlowCounts, Profile } from './types';
import { addDays, daysBetween, iso } from './dates';

/** PBAC (Higham, O'Brien & Shaw 1990): a total of 100 or more per period suggests heavy menstrual bleeding (>80 ml). */
export function pbacDay(f: FlowCounts): number {
  return (
    f.padLight * 1 +
    f.padMedium * 5 +
    f.padSoaked * 20 +
    f.tamponLight * 1 +
    f.tamponMedium * 5 +
    f.tamponSoaked * 10 +
    f.clotSmall * 1 +
    f.clotLarge * 5 +
    f.flooding * 5
  );
}
export const PBAC_HEAVY = 100;

export interface Period {
  start: string;
  end: string;
  days: number;
  pbac: number;
  logs: DayLog[];
}

/** Group bleeding days into periods; spotting alone does not start a period. A gap of 3+ days starts a new one. */
export function periods(logs: DayLog[]): Period[] {
  const bleed = logs.filter((l) => l.bleeding === 'period').sort((a, b) => a.date.localeCompare(b.date));
  const out: Period[] = [];
  let cur: DayLog[] = [];
  for (const l of bleed) {
    if (cur.length && daysBetween(cur[cur.length - 1].date, l.date) > 2) {
      out.push(make(cur));
      cur = [];
    }
    cur.push(l);
  }
  if (cur.length) out.push(make(cur));
  return out;
}

function make(ls: DayLog[]): Period {
  return {
    start: ls[0].date,
    end: ls[ls.length - 1].date,
    days: daysBetween(ls[0].date, ls[ls.length - 1].date) + 1,
    pbac: ls.reduce((n, l) => n + pbacDay(l.flow), 0),
    logs: ls,
  };
}

export function cycleLengths(ps: Period[]): number[] {
  const out: number[] = [];
  for (let i = 1; i < ps.length; i++) out.push(daysBetween(ps[i - 1].start, ps[i].start));
  return out.filter((n) => n >= 10 && n <= 120);
}

function median(xs: number[]): number {
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : Math.round((s[m - 1] + s[m]) / 2);
}

export interface Prediction {
  basedOn: 'history' | 'your estimate' | 'none';
  typical: number;
  min: number;
  max: number;
  variable: boolean; // cycle lengths differ by more than 7 days (often seen in PCOS)
  nextEarliest: string | null;
  nextLatest: string | null;
  nextLikely: string | null;
  cycleDay: number | null;
  onPeriod: boolean;
  phase: 'period' | 'follicular' | 'fertile' | 'luteal' | 'late' | 'unknown';
}

export function predict(profile: Profile, logs: DayLog[], today = iso()): Prediction {
  const ps = periods(logs);
  if (profile.cycleMode === 'suppressed') {
    // Periods are stopped by treatment: no cycle days, no forecasts.
    const onPeriod = logs.some((l) => l.date === today && l.bleeding === 'period');
    return { basedOn: 'none', typical: profile.usualCycleDays || 28, min: 0, max: 0, variable: false, nextEarliest: null, nextLatest: null, nextLikely: null, cycleDay: null, onPeriod, phase: 'unknown' };
  }
  const lens = cycleLengths(ps).slice(-6);
  const last = ps[ps.length - 1];
  let typical = profile.usualCycleDays || 28;
  let min = typical - 3;
  let max = typical + 3;
  let basedOn: Prediction['basedOn'] = last ? 'your estimate' : 'none';
  if (lens.length >= 2) {
    typical = median(lens);
    min = Math.min(...lens);
    max = Math.max(...lens);
    basedOn = 'history';
  }
  const variable = max - min > 7 || profile.cycleMode === 'irregular';
  if (profile.cycleMode === 'irregular' && lens.length < 2) {
    min = Math.max(18, typical - 10);
    max = typical + 15;
  }
  if (!last) {
    return { basedOn: 'none', typical, min, max, variable, nextEarliest: null, nextLatest: null, nextLikely: null, cycleDay: null, onPeriod: false, phase: 'unknown' };
  }
  const cycleDay = daysBetween(last.start, today) + 1;
  const onPeriod = daysBetween(last.end, today) <= 0 || logs.some((l) => l.date === today && l.bleeding === 'period');
  const nextLikely = addDays(last.start, typical);
  const nextEarliest = addDays(last.start, min);
  const nextLatest = addDays(last.start, max);
  let phase: Prediction['phase'] = 'unknown';
  if (onPeriod) phase = 'period';
  else if (cycleDay > max) phase = 'late';
  else if (!variable) {
    const ov = typical - 14; // ovulation is usually about 14 days before the next period
    if (cycleDay < ov - 3) phase = 'follicular';
    else if (cycleDay <= ov + 1) phase = 'fertile';
    else phase = 'luteal';
  }
  return { basedOn, typical, min, max, variable, nextEarliest, nextLatest, nextLikely, cycleDay, onPeriod, phase };
}

/** Phase of a past date, from logged periods (for mood-by-phase insights). */
export function phaseOn(date: string, ps: Period[]): 'period' | 'first half' | 'second half' | null {
  for (let i = 0; i < ps.length; i++) {
    const p = ps[i];
    if (date >= p.start && date <= p.end) return 'period';
    const next = ps[i + 1];
    if (next && date > p.end && date < next.start) {
      const len = daysBetween(p.start, next.start);
      const day = daysBetween(p.start, date) + 1;
      return day <= len / 2 ? 'first half' : 'second half';
    }
  }
  return null;
}

/* ---------- treatment mode (periods stopped by dienogest, continuous pill, hormonal IUD, GnRH…) ---------- */

export const TREATMENT_NAMES: Record<Suppressing, string> = {
  dienogest: 'Dienogest (Dynogest / Visanne)',
  pill: 'Continuous combined pill',
  iud: 'Hormonal IUD (Mirena / LNG-IUS)',
  gnrh: 'GnRH medicine (injection or tablets)',
  other: 'Another treatment that stops periods',
};
export const treatmentLabel = (k: Suppressing) => TREATMENT_NAMES[k];

export interface TreatmentStats {
  dayOnTreatment: number | null;
  bleedFreeDays: number | null; // days since the last logged bleeding or spotting (null = none logged since starting)
  bleedingToday: boolean;
  breakthrough30: number; // days with bleeding or spotting in the last 30 days
  heavyRecent: boolean; // any 'period'-level bleeding in the last 7 days
}

export function treatmentStats(profile: Profile, logs: DayLog[], today = iso()): TreatmentStats {
  const start = profile.treatment?.startDate ?? null;
  const dayOnTreatment = start && start <= today ? daysBetween(start, today) + 1 : null;
  const bleeds = logs.filter((l) => l.bleeding !== 'none' && (!start || l.date >= start) && l.date <= today).map((l) => l.date).sort();
  const lastBleed = bleeds[bleeds.length - 1];
  const since = addDays(today, -29);
  const week = addDays(today, -6);
  return {
    dayOnTreatment,
    bleedFreeDays: lastBleed ? daysBetween(lastBleed, today) : dayOnTreatment !== null ? dayOnTreatment - 1 : null,
    bleedingToday: lastBleed === today,
    breakthrough30: bleeds.filter((d) => d >= since).length,
    heavyRecent: logs.some((l) => l.date >= week && l.date <= today && l.bleeding === 'period'),
  };
}
