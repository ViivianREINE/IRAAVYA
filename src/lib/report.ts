// One-page doctor report, generated as a PDF on the phone and shared through the Android share sheet.
import { Platform } from 'react-native';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import type { Store } from './types';
import { PBAC_HEAVY, cycleLengths, periods, predict, treatmentLabel, treatmentStats } from './cycle';
import { effectsOf } from './meds';
import { gadBand, medMood, phqBand, sum } from './mind';
import { reliefStats, symptomCounts } from './insights';
import { addDays, iso, parseISO } from './dates';

const COND: Record<string, string> = { endo: 'Endometriosis', adeno: 'Adenomyosis', pcos: 'PCOS', pcod: 'PCOD', suspected: 'Suspected, not diagnosed', unsure: 'Not sure' };
const d = (s: string) => parseISO(s).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

function chartSvg(store: Store, days = 90) {
  const W = 680, H = 170, l = 28, r = 8, t = 10, b = 22;
  const start = addDays(iso(), -(days - 1));
  const byDate = new Map(store.logs.map((x) => [x.date, x]));
  const x = (i: number) => l + (i * (W - l - r)) / (days - 1);
  const yP = (p: number) => t + (1 - p / 10) * (H - t - b);
  const yM = (m: number) => t + (1 - (m - 1) / 4) * (H - t - b);
  let shades = '', pts = '', dots = '';
  for (let i = 0; i < days; i++) {
    const g = byDate.get(addDays(start, i));
    if (!g) continue;
    if (g.bleeding === 'period') shades += `<rect x="${x(i) - 3.5}" y="${t}" width="7.5" height="${H - t - b}" fill="#F3D9D6"/>`;
    if (g.pain !== null) pts += `${x(i).toFixed(1)},${yP(g.pain).toFixed(1)} `;
    if (g.mood !== null) dots += `<circle cx="${x(i).toFixed(1)}" cy="${yM(g.mood).toFixed(1)}" r="2.4" fill="#C9A27E"/>`;
  }
  const med = store.profile.meds.find((m) => m.watchMood && m.startDate >= start);
  const mi = med ? Math.round((parseISO(med.startDate).getTime() - parseISO(start).getTime()) / 864e5) : -1;
  const grid = [0, 5, 10].map((p) => `<line x1="${l}" x2="${W - r}" y1="${yP(p)}" y2="${yP(p)}" stroke="#EEDFD3"/><text x="${l - 6}" y="${yP(p) + 3}" font-size="9" text-anchor="end" fill="#9A837A">${p}</text>`).join('');
  return `<svg viewBox="0 0 ${W} ${H}" width="100%">${shades}${grid}${mi >= 0 ? `<line x1="${x(mi)}" x2="${x(mi)}" y1="${t}" y2="${H - b}" stroke="#6B4E43" stroke-dasharray="3 3"/><text x="${x(mi) + 4}" y="${t + 10}" font-size="9" fill="#6B4E43">${esc(med!.name)} started</text>` : ''}<polyline points="${pts}" fill="none" stroke="#B76E79" stroke-width="1.8"/>${dots}<text x="${l}" y="${H - 6}" font-size="9" fill="#9A837A">${d(start)}</text><text x="${W - r}" y="${H - 6}" font-size="9" text-anchor="end" fill="#9A837A">Today</text></svg>`;
}

export function reportHtml(store: Store): string {
  const since = addDays(iso(), -90);
  const logs = store.logs.filter((l) => l.date >= since);
  const ps = periods(store.logs).slice(-4);
  const lens = cycleLengths(periods(store.logs));
  const pr = predict(store.profile, store.logs);
  const pains = logs.filter((l) => l.pain !== null).map((l) => l.pain!);
  const pp = logs.filter((l) => l.bleeding === 'period' && l.pain !== null).map((l) => l.pain!);
  const areas = new Map<string, number>();
  logs.forEach((l) => l.painAreas.forEach((a) => areas.set(a, (areas.get(a) ?? 0) + 1)));
  const rel = reliefStats(store.relief).filter((r) => r.rated);
  const sym = symptomCounts(logs).slice(0, 8);
  const chk = store.checks[store.checks.length - 1];
  const watched = store.profile.meds.filter((m) => m.watchMood).map((m) => medMood(m, store.logs, store.checks));
  const sup = store.profile.cycleMode === 'suppressed' && store.profile.treatment ? store.profile.treatment : null;
  const tx = sup ? treatmentStats(store.profile, store.logs) : null;
  const FX: Record<string, string> = { stops: 'amenorrhoea expected', may_stop: 'may cause amenorrhoea', spotting: 'breakthrough bleeding', mood: 'mood effects listed', impulse: 'impulse-control effects listed', bone: 'bone density', flushes: 'vasomotor', clot: 'VTE risk', preg: 'teratogenic / contraception needed', dependence: 'dependence risk' };
  const tile = (k: string, v: string) => `<div class="tile"><small>${k}</small><b>${v}</b></div>`;
  return `<!doctype html><html><head><meta charset="utf-8"><style>
  body{font-family:-apple-system,Roboto,'Noto Sans',Arial,sans-serif;color:#4A3530;margin:28px;font-size:12px}
  h1{font-family:Georgia,serif;font-weight:500;font-size:20px;margin:0}
  .head{border-bottom:2px solid #B76E79;padding-bottom:8px;margin-bottom:12px;display:flex;justify-content:space-between;align-items:flex-end}
  .brand{color:#B76E79;letter-spacing:3px;font-size:11px}
  h4{color:#9C5560;margin:16px 0 6px;font-size:12.5px}
  .grid{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
  .tile{background:#FBF5EF;border-radius:8px;padding:8px}.tile small{display:block;color:#9A837A;font-size:10px}.tile b{font-size:15px}
  table{width:100%;border-collapse:collapse}th,td{text-align:left;padding:5px 4px;border-bottom:1px solid #EEDFD3}th{color:#9A837A;font-weight:500}
  .flag{color:#A8423F;font-weight:700}.note{color:#9A837A;font-size:10px;margin-top:14px}
  </style></head><body>
  <div class="head"><div><div class="brand">IRAAVYA</div><h1>Patient-reported summary (last 90 days)</h1>
  <div>${esc(store.profile.name || 'Patient')} · ${store.profile.conditions.map((c) => COND[c]).join(', ') || 'Condition not set'}</div></div><div>Generated ${d(iso())}</div></div>
  <div class="grid">
  ${tile('Worst pain (NRS 0–10)', pains.length ? `${Math.max(...pains)}/10` : '–')}
  ${tile('Average period-day pain', pp.length ? (pp.reduce((a, b) => a + b, 0) / pp.length).toFixed(1) : '–')}
  ${tile('Days activity missed', String(logs.filter((l) => l.missedActivity).length))}
  ${tx && sup ? tile('Treatment (periods suppressed)', `${esc(treatmentLabel(sup.kind))}, day ${tx.dayOnTreatment ?? '–'}`) : tile('Cycle length', lens.length ? `${Math.min(...lens)}–${Math.max(...lens)} days` : `~${store.profile.usualCycleDays} days (self-reported)`)}
  ${tx ? tile('Bleeding/spotting days, last 30', String(tx.breakthrough30)) : tile('Cycles vary > 7 days', pr.variable ? 'Yes' : 'No')}
  ${tile('Latest PHQ-9 / GAD-7', chk ? `${sum(chk.phq9)} / ${sum(chk.gad7)}` : '–')}
  </div>
  <h4>Daily pain (line), mood (dots, high = better) and period days (shaded)</h4>${chartSvg(store)}
  ${ps.length ? `<h4>Recent periods · PBAC ≥ ${PBAC_HEAVY} suggests heavy menstrual bleeding</h4><table><tr><th>Start</th><th>Days</th><th>PBAC</th><th>Max pain</th><th>Large clots</th><th>Flooding</th></tr>${ps
    .map((p) => `<tr><td>${d(p.start)}</td><td>${p.days}</td><td class="${p.pbac >= PBAC_HEAVY ? 'flag' : ''}">${p.pbac}</td><td>${Math.max(0, ...p.logs.map((l) => l.pain ?? 0))}</td><td>${p.logs.reduce((n, l) => n + l.flow.clotLarge, 0)}</td><td>${p.logs.reduce((n, l) => n + l.flow.flooding, 0)}</td></tr>`)
    .join('')}</table>` : ''}
  ${watched.length ? `<h4>Medication and mood (self-rated 1–5; 21 days before vs up to 60 days after start; association only)</h4><table><tr><th>Medicine</th><th>Started</th><th>Mood before</th><th>Mood after</th><th>PHQ-9 before → after</th></tr>${watched
    .map((w) => `<tr><td>${esc(w.med.name)}</td><td>${d(w.med.startDate)}</td><td>${w.before?.toFixed(1) ?? '–'}</td><td class="${w.status === 'lower' ? 'flag' : ''}">${w.after?.toFixed(1) ?? '–'}</td><td>${w.phqBefore !== null && w.phqAfter !== null ? `${w.phqBefore} → ${w.phqAfter}` : '–'}</td></tr>`)
    .join('')}</table>` : ''}
  ${store.profile.meds.length ? `<h4>Current medicines (self-reported)</h4><table><tr><th>Medicine</th><th>Since</th><th>Label notes</th></tr>${store.profile.meds
    .map((m) => `<tr><td>${esc(m.name)}</td><td>${d(m.startDate)}</td><td>${effectsOf(m).filter((e) => FX[e]).map((e) => FX[e]).join(', ') || '–'}</td></tr>`)
    .join('')}</table>` : ''}
  ${chk ? `<p>Latest check-in ${d(chk.date)}: PHQ-9 ${sum(chk.phq9)} (${phqBand(sum(chk.phq9))}), GAD-7 ${sum(chk.gad7)} (${gadBand(sum(chk.gad7))}).${chk.phq9[8] > 0 ? ' <span class="flag">PHQ-9 item 9 (thoughts of self-harm) answered above zero.</span>' : ''}</p>` : ''}
  ${areas.size ? `<h4>Pain locations (days)</h4><p>${[...areas.entries()].sort((a, b) => b[1] - a[1]).map(([a, n]) => `${a.replace(/([A-Z])/g, ' $1').toLowerCase()} (${n})`).join(', ')}</p>` : ''}
  ${sym.length ? `<h4>Frequent symptoms (days)</h4><p>${sym.map(([s, n]) => `${s.replace(/([A-Z])/g, ' $1').toLowerCase()} (${n})`).join(', ')}</p>` : ''}
  ${rel.length ? `<h4>Relief tried (mean fall in pain, n ratings)</h4><p>${rel.map((r) => `${r.method.replace(/([A-Z])/g, ' $1').toLowerCase()}: −${r.avgDrop.toFixed(1)} (${r.rated})`).join(' · ')}</p>` : ''}
  <p class="note">Self-reported data from the IRAAVYA app. Not a diagnosis. Pain: 0–10 Numeric Rating Scale. Bleeding: Pictorial Blood loss Assessment Chart (Higham, O'Brien & Shaw, BJOG 1990). PHQ-9 and GAD-7 (Pfizer, free to use).</p>
  </body></html>`;
}

export async function shareReport(store: Store) {
  const html = reportHtml(store);
  if (Platform.OS === 'web') {
    await Print.printAsync({ html });
    return;
  }
  const { uri } = await Print.printToFileAsync({ html, width: 595, height: 842 });
  if (await Sharing.isAvailableAsync()) await Sharing.shareAsync(uri, { mimeType: 'application/pdf', dialogTitle: 'IRAAVYA doctor report', UTI: 'com.adobe.pdf' });
}
