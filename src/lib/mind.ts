// Mood and mind. PHQ-9 and GAD-7 were developed by Drs Spitzer, Williams, Kroenke and colleagues
// with an educational grant from Pfizer; no permission is required to reproduce or use them.
// The app never diagnoses. Scores are shown with plain-language bands and a suggestion to talk to a doctor.
import type { DayLog, MindCheck, Medication } from './types';
import { addDays, daysBetween } from './dates';

export const PHQ9 = [
  'Little interest or pleasure in doing things',
  'Feeling down, depressed, or hopeless',
  'Trouble falling or staying asleep, or sleeping too much',
  'Feeling tired or having little energy',
  'Poor appetite or overeating',
  'Feeling bad about yourself, or that you are a failure or have let yourself or your family down',
  'Trouble concentrating on things, such as reading or watching television',
  'Moving or speaking so slowly that other people could have noticed, or the opposite: being so fidgety or restless that you have been moving around a lot more than usual',
  'Thoughts that you would be better off dead, or of hurting yourself in some way',
];

export const GAD7 = [
  'Feeling nervous, anxious, or on edge',
  'Not being able to stop or control worrying',
  'Worrying too much about different things',
  'Trouble relaxing',
  'Being so restless that it is hard to sit still',
  'Becoming easily annoyed or irritable',
  'Feeling afraid, as if something awful might happen',
];

export const ANSWERS = ['Not at all', 'Several days', 'More than half the days', 'Nearly every day'];

export const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

export function phqBand(score: number): string {
  if (score >= 20) return 'severe';
  if (score >= 15) return 'moderately severe';
  if (score >= 10) return 'moderate';
  if (score >= 5) return 'mild';
  return 'minimal';
}

export function gadBand(score: number): string {
  if (score >= 15) return 'severe';
  if (score >= 10) return 'moderate';
  if (score >= 5) return 'mild';
  return 'minimal';
}

/** Any answer above 0 on item 9 means the person should be offered support straight away. */
export function needsSafetyCard(c: MindCheck): boolean {
  return (c.phq9[8] ?? 0) > 0 || sum(c.phq9) >= 20;
}

export function needsDoctorNudge(c: MindCheck): boolean {
  return sum(c.phq9) >= 10 || sum(c.gad7) >= 10;
}

export interface MedMoodResult {
  med: Medication;
  before: number | null; // average daily mood (1–5) in the 21 days before starting
  after: number | null; // average since starting (up to 60 days)
  nBefore: number;
  nAfter: number;
  phqBefore: number | null;
  phqAfter: number | null;
  status: 'not enough data' | 'lower' | 'similar' | 'better';
}

/**
 * The medication–mood watch: compares mood before and after each medicine was started.
 * It only describes a change in the person's own logs; it cannot say the medicine caused it.
 */
export function medMood(med: Medication, logs: DayLog[], checks: MindCheck[]): MedMoodResult {
  const from = addDays(med.startDate, -21);
  const to = addDays(med.startDate, 60);
  const before = logs.filter((l) => l.mood !== null && l.date >= from && l.date < med.startDate);
  const after = logs.filter((l) => l.mood !== null && l.date >= med.startDate && l.date <= to && (!med.endDate || l.date <= med.endDate));
  const avg = (ls: DayLog[]) => (ls.length ? ls.reduce((n, l) => n + (l.mood ?? 0), 0) / ls.length : null);
  const b = avg(before);
  const a = avg(after);
  const phqB = checks.filter((c) => c.date < med.startDate && daysBetween(c.date, med.startDate) <= 42);
  const phqA = checks.filter((c) => c.date >= med.startDate && c.date <= to);
  const lastSum = (cs: MindCheck[]) => (cs.length ? sum(cs[cs.length - 1].phq9) : null);
  let status: MedMoodResult['status'] = 'not enough data';
  if (b !== null && a !== null && before.length >= 5 && after.length >= 5) {
    const d = a - b;
    status = d <= -0.7 ? 'lower' : d >= 0.7 ? 'better' : 'similar';
  }
  const pb = lastSum(phqB);
  const pa = lastSum(phqA);
  if (pb !== null && pa !== null && pa - pb >= 5) status = 'lower';
  return { med, before: b, after: a, nBefore: before.length, nAfter: after.length, phqBefore: pb, phqAfter: pa, status };
}

/** Medicines whose labels list mood or psychiatric side effects. Used only to suggest turning the watch on. */
export const MOOD_WATCH_MEDS = [
  { name: 'Dienogest (Dynogest / Visanne)', kind: 'hormonal' as const, why: 'Depressed mood is a listed side effect of progestins such as dienogest.' },
  { name: 'Cabergoline', kind: 'dopamine' as const, why: 'The label lists depression and warns about new urges (spending, gambling, eating, sexual).' },
  { name: 'Combined birth control pill', kind: 'hormonal' as const, why: 'Hormonal contraceptives can affect mood in some people.' },
  { name: 'GnRH medicine (leuprolide, elagolix, relugolix)', kind: 'hormonal' as const, why: 'Can cause mood changes and hot flushes.' },
  { name: 'Norethisterone', kind: 'hormonal' as const, why: 'A progestin; mood changes are possible.' },
  { name: 'Metformin', kind: 'insulin' as const, why: 'Common in PCOS; track to see your overall pattern.' },
  { name: 'Letrozole', kind: 'hormonal' as const, why: 'Used for ovulation in PCOS; mood changes are possible.' },
  { name: 'Mefenamic acid / ibuprofen', kind: 'painkiller' as const, why: 'Painkiller; tracked for relief, not mood.' },
];
