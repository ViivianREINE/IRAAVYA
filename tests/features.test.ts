import { test } from 'node:test';
import assert from 'node:assert/strict';
import { matchMed, MEDS, suppressingMed } from '../src/lib/meds';
import { predict, treatmentStats } from '../src/lib/cycle';
import { applyTool } from '../src/voice/tools';
import { emptyLog, type Store } from '../src/lib/types';
import { addDays } from '../src/lib/dates';

const T = '2026-12-19';
const base = (): Store => ({ profile: { name: '', conditions: [], usualCycleDays: 28, usualPeriodDays: 5, meds: [], onboardedAt: T }, logs: [], relief: [], checks: [] });

test('medicine library: unique ids, every brand findable', () => {
  assert.equal(new Set(MEDS.map((m) => m.id)).size, MEDS.length);
  assert.equal(matchMed('Visanne')?.id, 'dienogest');
  assert.equal(matchMed('dynogest 2mg')?.id, 'dienogest');
  assert.equal(matchMed('Meftal-Spas')?.id, 'meftalspas');
  assert.equal(matchMed('cabgolin')?.id, 'cabergoline');
  assert.equal(matchMed('Ryeqo')?.id, 'relugolixct');
  assert.equal(matchMed('zzzz'), null);
});

test('suppressing medicine is detected', () => {
  const meds = [{ id: 'a', name: 'Dienogest', libId: 'dienogest', kind: 'hormonal' as const, startDate: T, watchMood: true }];
  assert.ok(suppressingMed(meds));
  assert.equal(suppressingMed([{ ...meds[0], libId: 'metformin' }]), null);
});

test('treatment mode turns predictions off and counts bleed-free days', () => {
  const s = base();
  s.profile.cycleMode = 'suppressed';
  s.profile.treatment = { kind: 'dienogest', startDate: addDays(T, -40) };
  s.logs = [{ ...emptyLog(addDays(T, -10)), bleeding: 'spotting' }];
  const p = predict(s.profile, s.logs, T);
  assert.equal(p.nextLikely, null);
  assert.equal(p.cycleDay, null);
  const tx = treatmentStats(s.profile, s.logs, T);
  assert.equal(tx.dayOnTreatment, 41);
  assert.equal(tx.bleedFreeDays, 10);
  assert.equal(tx.breakthrough30, 1);
  assert.equal(tx.heavyRecent, false);
});

test('irregular mode always shows a range', () => {
  const s = base();
  s.profile.cycleMode = 'irregular';
  s.logs = [{ ...emptyLog(addDays(T, -5)), bleeding: 'period' }];
  const p = predict(s.profile, s.logs, T);
  assert.equal(p.variable, true);
  assert.ok(p.nextEarliest && p.nextLatest && p.nextEarliest < p.nextLatest);
});

test('voice tools save what she said', () => {
  const r = applyTool(base(), 'log_today', { pain: '7', bleeding: 'heavy', mood: 2, symptoms: ['bloating', 'nonsense'] }, T)!;
  const l = r.store.logs.find((x) => x.date === T)!;
  assert.equal(l.pain, 7);
  assert.equal(l.bleeding, 'period');
  assert.equal(l.flow.padSoaked, 1);
  assert.deepEqual(l.symptoms, ['bloating']);
  const t2 = applyTool(r.store, 'set_periods_status', { mode: 'suppressed', treatment: 'gnrh', started_days_ago: 14 }, T)!;
  assert.equal(t2.store.profile.cycleMode, 'suppressed');
  assert.equal(t2.store.profile.treatment?.startDate, addDays(T, -14));
  assert.equal(applyTool(base(), 'log_today', { pain: 'lots' }, T), null);
  assert.equal(applyTool(base(), 'open_screen', { screen: 'breathing' }, T)?.route, '/calm');
});
