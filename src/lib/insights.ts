import type { DayLog, ReliefEvent, ReliefMethod } from './types';
import { periods, phaseOn } from './cycle';

export interface ReliefStat {
  method: ReliefMethod;
  uses: number;
  avgDrop: number; // average fall in pain (0–10 points), only events with an "after" score
  rated: number;
}

/** Which relief methods actually lowered pain for this person. */
export function reliefStats(events: ReliefEvent[]): ReliefStat[] {
  const by = new Map<ReliefMethod, ReliefEvent[]>();
  for (const e of events) by.set(e.method, [...(by.get(e.method) ?? []), e]);
  const out: ReliefStat[] = [];
  for (const [method, es] of by) {
    const rated = es.filter((e) => e.painAfter !== null);
    const avgDrop = rated.length ? rated.reduce((n, e) => n + (e.painBefore - (e.painAfter ?? e.painBefore)), 0) / rated.length : 0;
    out.push({ method, uses: es.length, avgDrop, rated: rated.length });
  }
  return out.sort((a, b) => b.avgDrop - a.avgDrop || b.uses - a.uses);
}

export function moodByPhase(logs: DayLog[]) {
  const ps = periods(logs);
  const groups: Record<string, number[]> = { period: [], 'first half': [], 'second half': [] };
  for (const l of logs) {
    if (l.mood === null) continue;
    const ph = phaseOn(l.date, ps);
    if (ph) groups[ph].push(l.mood);
  }
  return Object.entries(groups).map(([phase, xs]) => ({
    phase,
    n: xs.length,
    avg: xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null,
  }));
}

export function symptomCounts(logs: DayLog[]) {
  const m = new Map<string, number>();
  for (const l of logs) for (const s of l.symptoms) m.set(s, (m.get(s) ?? 0) + 1);
  return [...m.entries()].sort((a, b) => b[1] - a[1]);
}
