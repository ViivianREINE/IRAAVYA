export type Condition = 'endo' | 'adeno' | 'pcos' | 'pcod' | 'suspected' | 'unsure';

export interface Medication {
  id: string;
  name: string; // e.g. "Dienogest (Dynogest / Visanne) 2 mg"
  kind: 'hormonal' | 'dopamine' | 'painkiller' | 'insulin' | 'other';
  startDate: string; // YYYY-MM-DD
  endDate?: string;
  watchMood: boolean; // include in the medication–mood watch
  libId?: string; // id in the medicine library (src/lib/meds.ts)
  effects?: import('./meds').Effect[]; // for medicines added by the person and looked up by AI
  aiSummary?: string; // short AI explanation in the person's language (medicines not in the library)
  aiSources?: string[]; // web sources the AI used
  dose?: string;
}

/** Treatments that commonly stop periods (amenorrhoea is expected and usually the goal). */
export const SUPPRESSING = ['dienogest', 'pill', 'iud', 'gnrh', 'other'] as const;
export type Suppressing = (typeof SUPPRESSING)[number];

/** 'cycle' = gets periods; 'suppressed' = periods stopped by treatment; 'irregular' = periods too unpredictable to forecast. */
export type CycleMode = 'cycle' | 'suppressed' | 'irregular';

export interface Treatment {
  kind: Suppressing;
  startDate: string; // YYYY-MM-DD
}

export interface Profile {
  name: string;
  conditions: Condition[];
  usualCycleDays: number; // the person's own guess, used until real cycles are logged
  usualPeriodDays: number;
  meds: Medication[];
  onboardedAt: string | null;
  cycleMode?: CycleMode; // missing = 'cycle' (older saved data)
  treatment?: Treatment | null;
}

/** Counts of products used today, by how soaked they were (PBAC, Higham 1990). */
export interface FlowCounts {
  padLight: number;
  padMedium: number;
  padSoaked: number;
  tamponLight: number;
  tamponMedium: number;
  tamponSoaked: number;
  clotSmall: number;
  clotLarge: number;
  flooding: number; // episodes of leaking through
}

export const PAIN_TYPES = ['cramping', 'stabbing', 'burning', 'aching', 'pressing', 'radiating'] as const;
export type PainType = (typeof PAIN_TYPES)[number];

export const PAIN_AREAS = ['lowerBelly', 'pelvis', 'lowerBack', 'legs', 'rectum', 'upperBelly', 'head', 'breasts'] as const;
export type PainArea = (typeof PAIN_AREAS)[number];

export const SYMPTOMS = {
  common: ['bloating', 'fatigue', 'nausea', 'headache', 'breastTender', 'sleepPoor', 'brainFog'],
  endo: ['painPoo', 'painPee', 'painSex', 'endoBelly', 'constipation', 'diarrhoea', 'spotting'],
  pcos: ['acne', 'facialHair', 'hairThinning', 'cravings', 'darkPatches', 'weightChange', 'oilySkin'],
} as const;
export type Symptom = (typeof SYMPTOMS)[keyof typeof SYMPTOMS][number];

export const EMOTIONS = ['calm', 'hopeful', 'irritable', 'anxious', 'sad', 'numb', 'overwhelmed', 'tearful', 'angry', 'lonely'] as const;
export type Emotion = (typeof EMOTIONS)[number];

export interface DayLog {
  date: string; // YYYY-MM-DD
  bleeding: 'none' | 'spotting' | 'period';
  flow: FlowCounts;
  pain: number | null; // worst pain today, 0–10 (Numeric Rating Scale)
  painTypes: PainType[];
  painAreas: PainArea[];
  symptoms: Symptom[];
  mood: number | null; // 1 (very low) to 5 (very good)
  emotions: Emotion[];
  energy: number | null; // 1–5
  sleepHours: number | null;
  medsTaken: string[]; // medication ids taken today
  missedActivity: boolean;
  note: string;
}

export const RELIEF_METHODS = [
  'painkiller',
  'hotWaterBag',
  'heatPatch',
  'tens',
  'rest',
  'yoga',
  'warmDrink',
  'shower',
  'other',
] as const;
export type ReliefMethod = (typeof RELIEF_METHODS)[number];

export interface ReliefEvent {
  id: string;
  date: string;
  time: string; // HH:MM
  method: ReliefMethod;
  detail: string; // e.g. "Mefenamic acid 500 mg"
  painBefore: number;
  painAfter: number | null; // filled in 30–60 minutes later
}

/** Weekly mind check-in using PHQ-9 and GAD-7 (free to use, Pfizer). */
export interface MindCheck {
  id: string;
  date: string;
  phq9: number[]; // 9 answers, 0–3
  gad7: number[]; // 7 answers, 0–3
}

export interface Store {
  profile: Profile;
  logs: DayLog[];
  relief: ReliefEvent[];
  checks: MindCheck[];
}

export const emptyFlow = (): FlowCounts => ({
  padLight: 0,
  padMedium: 0,
  padSoaked: 0,
  tamponLight: 0,
  tamponMedium: 0,
  tamponSoaked: 0,
  clotSmall: 0,
  clotLarge: 0,
  flooding: 0,
});

export const emptyLog = (date: string): DayLog => ({
  date,
  bleeding: 'none',
  flow: emptyFlow(),
  pain: null,
  painTypes: [],
  painAreas: [],
  symptoms: [],
  mood: null,
  emotions: [],
  energy: null,
  sleepHours: null,
  medsTaken: [],
  missedActivity: false,
  note: '',
});
