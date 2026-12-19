// Medicine library for endometriosis, adenomyosis, PCOS/PCOD and related symptoms.
// Built from: ESHRE Endometriosis Guideline 2022; NICE NG73 (2024 update), NICE TA1067 (linzagolix, 2025) and
// TA relugolix CT (2025); ACOG; the International Evidence-based PCOS Guideline 2023 (Monash/ESHRE/ASRM);
// FOGSI good-practice recommendations; FDA/EMA/CDSCO product labels for listed side effects and warnings.
// Brand names include common Indian brands. This is information for tracking, not a prescribing guide.
import type { Medication } from './types';

export type Effect =
  | 'stops' // periods usually stop (amenorrhoea is expected)
  | 'may_stop' // periods often become very light or stop
  | 'regulates' // can make cycles more regular
  | 'lighter' // reduces menstrual bleeding
  | 'spotting' // irregular spotting / breakthrough bleeding is common
  | 'mood' // mood changes, low mood or anxiety are listed; include in the medicine–mood watch
  | 'impulse' // new urges (gambling, spending, eating, sexual) are listed
  | 'bone' // bone density loss with longer use
  | 'flushes' // hot flushes, night sweats
  | 'gi' // stomach upset, nausea, diarrhoea
  | 'dizzy' // dizziness, drowsiness
  | 'weight' // weight change
  | 'clot' // raises blood-clot risk; extra caution with migraine with aura, smoking over 35, past clots
  | 'preg' // must not be used in pregnancy, or needs reliable contraception
  | 'dependence'; // can cause dependence; use only as prescribed

export type MedGroup = 'endo' | 'pcos' | 'pain' | 'bleeding' | 'other';

export interface MedInfo {
  id: string;
  name: string; // generic name as people say it
  brands: string[];
  group: MedGroup;
  kind: Medication['kind'];
  effects: Effect[];
}

const m = (id: string, name: string, brands: string[], group: MedGroup, kind: Medication['kind'], effects: Effect[]): MedInfo => ({ id, name, brands, group, kind, effects });

export const MEDS: MedInfo[] = [
  // ---- Endometriosis and adenomyosis: hormonal treatments ----
  m('dienogest', 'Dienogest 2 mg', ['Visanne', 'Dynogest', 'Dinogest', 'Endogest'], 'endo', 'hormonal', ['may_stop', 'spotting', 'mood', 'weight']),
  m('neta', 'Norethisterone (norethindrone acetate)', ['Primolut-N', 'Regestrone', 'Aygestin', 'Noethis'], 'endo', 'hormonal', ['may_stop', 'spotting', 'mood', 'weight']),
  m('mpa', 'Medroxyprogesterone tablets', ['Provera', 'Meprate', 'Modus'], 'endo', 'hormonal', ['may_stop', 'spotting', 'mood', 'weight']),
  m('dmpa', 'Medroxyprogesterone injection (DMPA)', ['Depo-Provera', 'Sayana Press', 'Antara'], 'endo', 'hormonal', ['stops', 'spotting', 'mood', 'bone', 'weight']),
  m('dydrogesterone', 'Dydrogesterone', ['Duphaston', 'Dydroboon'], 'endo', 'hormonal', ['regulates', 'dizzy']),
  m('desogestrel', 'Desogestrel progestogen-only pill', ['Cerazette', 'Cerelle', 'Desofem'], 'endo', 'hormonal', ['may_stop', 'spotting', 'mood']),
  m('implant', 'Etonogestrel implant', ['Nexplanon', 'Implanon'], 'endo', 'hormonal', ['may_stop', 'spotting', 'mood']),
  m('lngius', 'Levonorgestrel IUD (hormonal coil)', ['Mirena', 'Kyleena', 'Jaydess'], 'endo', 'hormonal', ['lighter', 'may_stop', 'spotting', 'mood']),
  m('coc', 'Combined birth control pill (incl. continuous use)', ['Ovral-L', 'Novelon', 'Femilon', 'Loette', 'Microgynon'], 'endo', 'hormonal', ['may_stop', 'regulates', 'spotting', 'mood', 'clot']),
  m('drsp', 'Drospirenone + ethinylestradiol pill', ['Yasmin', 'Yaz', 'Crisanta', 'Tydroz'], 'pcos', 'hormonal', ['regulates', 'lighter', 'spotting', 'mood', 'clot']),
  m('ring', 'Contraceptive ring or patch', ['NuvaRing', 'Evra'], 'endo', 'hormonal', ['may_stop', 'regulates', 'spotting', 'mood', 'clot']),
  m('leuprolide', 'Leuprolide (GnRH agonist)', ['Lupron Depot', 'Lucrin', 'Eligard', 'Leuprolide Depot'], 'endo', 'hormonal', ['stops', 'flushes', 'bone', 'mood']),
  m('goserelin', 'Goserelin (GnRH agonist)', ['Zoladex'], 'endo', 'hormonal', ['stops', 'flushes', 'bone', 'mood']),
  m('triptorelin', 'Triptorelin (GnRH agonist)', ['Decapeptyl', 'Trelstar', 'Pamorelin'], 'endo', 'hormonal', ['stops', 'flushes', 'bone', 'mood']),
  m('nafarelin', 'Nafarelin nasal spray (GnRH agonist)', ['Synarel'], 'endo', 'hormonal', ['stops', 'flushes', 'bone', 'mood']),
  m('elagolix', 'Elagolix (GnRH antagonist)', ['Orilissa'], 'endo', 'hormonal', ['may_stop', 'flushes', 'bone', 'mood', 'preg']),
  m('relugolixct', 'Relugolix + estradiol + norethisterone', ['Ryeqo', 'Myfembree'], 'endo', 'hormonal', ['may_stop', 'flushes', 'bone', 'mood', 'clot', 'preg']),
  m('linzagolix', 'Linzagolix (GnRH antagonist)', ['Yselty'], 'endo', 'hormonal', ['may_stop', 'flushes', 'bone', 'mood', 'preg']),
  m('addback', 'Add-back therapy (estradiol + norethisterone, or tibolone)', ['Livial', 'Kliovance', 'Progynova + Primolut-N'], 'endo', 'hormonal', ['spotting', 'mood']),
  m('letrozole', 'Letrozole', ['Femara', 'Letroz', 'Fertigyn-L', 'Letoval'], 'pcos', 'hormonal', ['flushes', 'dizzy', 'bone', 'preg']),
  m('anastrozole', 'Anastrozole', ['Arimidex', 'Armotraz'], 'endo', 'hormonal', ['flushes', 'bone', 'preg']),
  m('danazol', 'Danazol', ['Danogen', 'Danol', 'Ladogal'], 'endo', 'hormonal', ['may_stop', 'weight', 'mood', 'preg']),

  // ---- PCOS / PCOD ----
  m('metformin', 'Metformin', ['Glycomet', 'Glucophage', 'Obimet', 'Gluconorm'], 'pcos', 'insulin', ['regulates', 'gi']),
  m('inositol', 'Myo-inositol (with D-chiro-inositol)', ['Ovafit', 'Fertisure-F', 'Inofolic', 'Ovaa-Shield'], 'pcos', 'other', ['regulates']),
  m('clomiphene', 'Clomiphene citrate', ['Clomid', 'Fertomid', 'Siphene', 'Ovofar'], 'pcos', 'hormonal', ['flushes', 'mood', 'preg']),
  m('cpa', 'Cyproterone acetate + ethinylestradiol', ['Diane-35', 'Krimson-35', 'Ginette-35', 'Dianette'], 'pcos', 'hormonal', ['regulates', 'mood', 'clot', 'preg']),
  m('spironolactone', 'Spironolactone', ['Aldactone', 'Spiractin'], 'pcos', 'other', ['spotting', 'dizzy', 'preg']),
  m('finasteride', 'Finasteride (for hair growth or hair loss)', ['Finpecia', 'Propecia'], 'pcos', 'other', ['mood', 'preg']),
  m('eflornithine', 'Eflornithine cream (facial hair)', ['Vaniqa'], 'pcos', 'other', []),
  m('semaglutide', 'Semaglutide', ['Ozempic', 'Wegovy', 'Rybelsus'], 'pcos', 'insulin', ['gi', 'weight', 'mood', 'preg']),
  m('liraglutide', 'Liraglutide', ['Saxenda', 'Victoza'], 'pcos', 'insulin', ['gi', 'weight', 'mood', 'preg']),
  m('tirzepatide', 'Tirzepatide', ['Mounjaro', 'Zepbound'], 'pcos', 'insulin', ['gi', 'weight', 'preg']),
  m('orlistat', 'Orlistat', ['Xenical', 'Obelit'], 'pcos', 'other', ['gi']),
  m('isotretinoin', 'Isotretinoin (for acne)', ['Accutane', 'Isotroin', 'Sotret'], 'pcos', 'other', ['mood', 'preg']),
  m('progesterone', 'Micronised progesterone', ['Susten', 'Utrogestan', 'Prometrium', 'Gestofit'], 'pcos', 'hormonal', ['regulates', 'dizzy', 'mood']),

  // ---- Pain relief ----
  m('mefenamic', 'Mefenamic acid', ['Meftal', 'Ponstan', 'Mefkind'], 'pain', 'painkiller', ['gi', 'lighter']),
  m('meftalspas', 'Mefenamic acid + dicyclomine', ['Meftal-Spas', 'Cyclopam-MF'], 'pain', 'painkiller', ['gi', 'dizzy']),
  m('ibuprofen', 'Ibuprofen', ['Brufen', 'Advil', 'Nurofen', 'Ibugesic'], 'pain', 'painkiller', ['gi', 'lighter']),
  m('naproxen', 'Naproxen', ['Naprosyn', 'Aleve', 'Xenobid'], 'pain', 'painkiller', ['gi', 'lighter']),
  m('diclofenac', 'Diclofenac', ['Voveran', 'Voltaren'], 'pain', 'painkiller', ['gi']),
  m('paracetamol', 'Paracetamol', ['Crocin', 'Dolo 650', 'Calpol', 'Tylenol'], 'pain', 'painkiller', []),
  m('drotaverine', 'Drotaverine (for cramps)', ['Drotin', 'Drotin-M', 'No-Spa'], 'pain', 'painkiller', ['dizzy']),
  m('hyoscine', 'Hyoscine butylbromide (for cramps)', ['Buscopan'], 'pain', 'painkiller', ['dizzy']),
  m('tramadol', 'Tramadol', ['Ultram', 'Contramal', 'Tramazac'], 'pain', 'painkiller', ['dizzy', 'gi', 'mood', 'dependence']),
  m('gabapentinoid', 'Gabapentin or pregabalin (nerve pain)', ['Neurontin', 'Gabapin', 'Lyrica', 'Pregabid'], 'pain', 'other', ['dizzy', 'weight', 'mood', 'dependence']),
  m('amitriptyline', 'Amitriptyline or nortriptyline (nerve pain)', ['Tryptomer', 'Sensival', 'Elavil'], 'pain', 'other', ['dizzy', 'weight', 'mood']),

  // ---- Heavy bleeding and anaemia ----
  m('txa', 'Tranexamic acid', ['Pause', 'Trapic', 'Lysteda', 'Cyklokapron'], 'bleeding', 'other', ['lighter', 'clot', 'gi']),
  m('ulipristal', 'Ulipristal acetate (for fibroids)', ['Esmya', 'Fibristal', 'Ulipris'], 'bleeding', 'hormonal', ['may_stop', 'flushes', 'preg']),
  m('iron', 'Iron tablets or injection', ['Orofer', 'Livogen', 'Autrin', 'Ferinject'], 'bleeding', 'other', ['gi']),

  // ---- Other medicines often used alongside ----
  m('cabergoline', 'Cabergoline', ['Dostinex', 'Cabgolin', 'Caberlin'], 'other', 'dopamine', ['mood', 'impulse', 'dizzy', 'gi']),
  m('bromocriptine', 'Bromocriptine', ['Parlodel', 'Proctinal'], 'other', 'dopamine', ['mood', 'impulse', 'dizzy', 'gi']),
  m('vitd', 'Vitamin D', ['Uprise-D3', 'Calcirol', 'D-Rise'], 'other', 'other', []),
  m('omega3', 'Omega-3 fish oil', ['Maxepa', 'Seacod'], 'other', 'other', []),
];

export const MED_GROUPS: MedGroup[] = ['endo', 'pcos', 'pain', 'bleeding', 'other'];

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

/** Find a library medicine by generic or brand name (also matches partial words like "visanne 2mg"). */
export function matchMed(q: string): MedInfo | null {
  const n = norm(q);
  if (!n) return null;
  let best: MedInfo | null = null;
  let bestScore = 0;
  for (const med of MEDS) {
    for (const cand of [med.name, ...med.brands, med.id]) {
      const c = norm(cand);
      let score = 0;
      if (c === n) score = 100;
      else if (n.includes(c) && c.length >= 4) score = 60 + c.length;
      else if (c.startsWith(n) && n.length >= 3) score = 40 + n.length;
      else if (c.split(' ').some((w) => w.length >= 4 && n.split(' ').includes(w))) score = 30;
      if (score > bestScore) {
        bestScore = score;
        best = med;
      }
    }
  }
  return bestScore >= 30 ? best : null;
}

export function searchMeds(q: string): MedInfo[] {
  const n = norm(q);
  if (!n) return MEDS;
  return MEDS.filter((x) => [x.name, ...x.brands].some((c) => norm(c).includes(n)));
}

export const medById = (id?: string) => MEDS.find((x) => x.id === id) ?? null;

/** Effects of a medicine the person takes: from the library, or from the AI lookup for medicines not in it. */
export function effectsOf(med: Medication): Effect[] {
  return med.effects ?? medById(med.libId)?.effects ?? [];
}

/** True if any current medicine usually or often stops periods. */
export function suppressingMed(meds: Medication[]): Medication | null {
  return meds.find((x) => !x.endDate && effectsOf(x).some((e) => e === 'stops' || e === 'may_stop')) ?? null;
}

/** Which treatment-mode type a period-stopping medicine belongs to. */
export function treatmentKindFor(med: Medication): import('./types').Suppressing {
  const id = med.libId ?? '';
  if (id === 'dienogest') return 'dienogest';
  if (['coc', 'drsp', 'ring', 'cpa'].includes(id)) return 'pill';
  if (id === 'lngius') return 'iud';
  if (['leuprolide', 'goserelin', 'triptorelin', 'nafarelin', 'elagolix', 'relugolixct', 'linzagolix'].includes(id)) return 'gnrh';
  return 'other';
}

/** The medicine entry that goes with a treatment chosen in treatment mode (so the mood watch includes it). */
export function medForTreatment(kind: import('./types').Suppressing, startDate: string): Medication | null {
  const lib: Partial<Record<import('./types').Suppressing, string>> = { dienogest: 'dienogest', pill: 'coc', iud: 'lngius' };
  const info = lib[kind] ? medById(lib[kind]) : null;
  if (info) return { id: `${info.id}-tx`, name: info.name, libId: info.id, kind: info.kind, startDate, watchMood: true };
  if (kind === 'gnrh') return { id: 'gnrh-tx', name: 'GnRH medicine (injection or tablets)', kind: 'hormonal', startDate, watchMood: true, effects: ['stops', 'flushes', 'bone', 'mood'] };
  return null;
}
