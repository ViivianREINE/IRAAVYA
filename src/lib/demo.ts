// Made-up sample data for demos ONLY. A woman with endometriosis who starts dienogest about 7 weeks ago.
import type { DayLog, MindCheck, ReliefEvent, Store, Symptom, ReliefMethod } from './types';
import { emptyFlow } from './types';
import { addDays, iso, uid } from './dates';

function rng(seed: number) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) / 2147483647);
}

export function demoStore(): Store {
  const r = rng(7);
  const today = iso();
  const start = addDays(today, -120);
  const medStart = addDays(today, -50);
  const logs: DayLog[] = [];
  const relief: ReliefEvent[] = [];
  const cycleStarts = [0, 30, 57, 89, 118]; // cycle lengths 30, 27, 32, 29; a period is in progress today
  for (let i = 0; i <= 120; i++) {
    const date = addDays(start, i);
    if (r() < 0.1) continue; // missed days, like real life
    const cs = [...cycleStarts].reverse().find((c) => c <= i) ?? 0;
    const cd = i - cs;
    const onPeriod = cd < 5;
    const onMed = date >= medStart;
    const flow = emptyFlow();
    if (onPeriod) {
      if (cd === 0) { flow.padMedium = 2; flow.padSoaked = 2; flow.clotLarge = 1; }
      else if (cd === 1) { flow.padMedium = 2; flow.padSoaked = 1; flow.clotSmall = 2; flow.flooding = cs === 57 ? 1 : 0; }
      else if (cd === 2) { flow.padMedium = 2; flow.padLight = 1; }
      else flow.padLight = 2;
    }
    const pain = onPeriod ? Math.max(3, Math.round(8 - cd * 1.2 + r() * 1.5)) : r() < 0.2 ? Math.round(3 + r() * 2) : Math.round(r() * 2);
    const symptoms: Symptom[] = [];
    if (onPeriod && cd < 3 && r() < 0.7) symptoms.push('painPoo');
    if (r() < 0.3) symptoms.push('bloating');
    if (onPeriod && r() < 0.5) symptoms.push('fatigue');
    if (r() < 0.15) symptoms.push('endoBelly');
    if (onPeriod && r() < 0.3) symptoms.push('nausea');
    // mood: a little lower before periods, and lower after starting dienogest
    let mood = 4 - (cd > 23 ? 1 : 0) - (onPeriod && cd < 2 ? 1 : 0) + (r() < 0.3 ? 1 : 0) - (r() < 0.2 ? 1 : 0);
    if (onMed) mood -= 1;
    mood = Math.max(1, Math.min(5, mood));
    logs.push({
      date,
      bleeding: onPeriod ? 'period' : 'none',
      flow,
      pain,
      painTypes: onPeriod ? ['cramping', 'radiating'] : pain > 2 ? ['aching'] : [],
      painAreas: onPeriod ? ['lowerBelly', 'lowerBack'] : pain > 2 ? ['pelvis'] : [],
      symptoms,
      mood,
      emotions: mood <= 2 ? (r() < 0.5 ? ['sad', 'tearful'] : ['irritable', 'overwhelmed']) : mood >= 4 ? ['calm'] : ['anxious'],
      energy: Math.max(1, Math.min(5, mood + (r() < 0.5 ? 0 : -1))),
      sleepHours: Math.round((6 + r() * 2.5) * 2) / 2,
      medsTaken: onMed ? ['m-dng'] : [],
      missedActivity: onPeriod && cd < 2 && pain >= 7,
      note: '',
    });
    if (onPeriod && cd < 3) {
      const methods: ReliefMethod[] = ['hotWaterBag', 'painkiller', 'heatPatch', 'rest'];
      const m = methods[Math.floor(r() * methods.length)];
      const drop = m === 'painkiller' ? 3 : m === 'hotWaterBag' ? 2 : m === 'heatPatch' ? 2 : 1;
      relief.push({
        id: uid(),
        date,
        time: '10:30',
        method: m,
        detail: m === 'painkiller' ? 'Mefenamic acid 500 mg' : '',
        painBefore: pain,
        painAfter: Math.max(0, pain - drop - (r() < 0.4 ? 1 : 0)),
      });
    }
  }
  const checks: MindCheck[] = [
    { id: uid(), date: addDays(today, -63), phq9: [1, 1, 1, 1, 0, 0, 1, 0, 0], gad7: [1, 1, 1, 1, 0, 1, 0] },
    { id: uid(), date: addDays(today, -21), phq9: [2, 2, 1, 2, 1, 1, 1, 0, 0], gad7: [2, 1, 2, 1, 1, 2, 1] },
    { id: uid(), date: addDays(today, -4), phq9: [2, 2, 2, 2, 1, 2, 1, 1, 0], gad7: [2, 2, 2, 1, 1, 2, 1] },
  ];
  return {
    profile: {
      name: 'Ananya',
      conditions: ['endo'],
      usualCycleDays: 29,
      usualPeriodDays: 5,
      meds: [
        { id: 'm-dng', name: 'Dienogest 2 mg', libId: 'dienogest', kind: 'hormonal', startDate: medStart, watchMood: true },
        { id: 'm-mef', name: 'Mefenamic acid', libId: 'mefenamic', kind: 'painkiller', startDate: medStart, watchMood: false },
      ],
      onboardedAt: new Date().toISOString(),
    },
    logs,
    relief,
    checks,
  };
}
