import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pbacDay, periods, predict } from '../src/lib/cycle';
import { medMood, needsSafetyCard, phqBand, gadBand } from '../src/lib/mind';
import { reliefStats } from '../src/lib/insights';
import { demoStore } from '../src/lib/demo';
import { emptyFlow, emptyLog } from '../src/lib/types';
import { addDays, iso } from '../src/lib/dates';

test('PBAC scoring follows Higham chart weights', () => {
  const f = { ...emptyFlow(), padLight: 1, padMedium: 1, padSoaked: 1, clotSmall: 1, clotLarge: 1, flooding: 1 };
  assert.equal(pbacDay(f), 1 + 5 + 20 + 1 + 5 + 5);
  assert.equal(pbacDay({ ...emptyFlow(), tamponSoaked: 2 }), 20);
});

test('periods group bleeding days; spotting does not start a period', () => {
  const s = '2026-10-01';
  const logs = [0, 1, 2, 3, 30, 31, 32].map((i) => ({ ...emptyLog(addDays(s, i)), bleeding: 'period' as const }));
  logs.push({ ...emptyLog(addDays(s, 15)), bleeding: 'spotting' } as (typeof logs)[number]);
  const ps = periods(logs);
  assert.equal(ps.length, 2);
  assert.equal(ps[0].days, 4);
});

test('irregular cycles produce a range and the variable flag', () => {
  const s = '2026-01-01';
  const starts = [0, 28, 70, 100]; // 28, 42, 30
  const logs = starts.flatMap((st) => [0, 1, 2].map((i) => ({ ...emptyLog(addDays(s, st + i)), bleeding: 'period' as const })));
  const profile = { name: '', conditions: [], usualCycleDays: 28, usualPeriodDays: 5, meds: [], onboardedAt: 'x' };
  const p = predict(profile, logs, addDays(s, 110));
  assert.equal(p.variable, true);
  assert.equal(p.min, 28);
  assert.equal(p.max, 42);
  assert.equal(p.cycleDay, 11);
});

test('PHQ-9 item 9 above zero always shows the safety card', () => {
  assert.equal(needsSafetyCard({ id: 'a', date: iso(), phq9: [0, 0, 0, 0, 0, 0, 0, 0, 1], gad7: [0, 0, 0, 0, 0, 0, 0] }), true);
  assert.equal(needsSafetyCard({ id: 'b', date: iso(), phq9: [1, 1, 1, 1, 1, 1, 1, 1, 0], gad7: [0, 0, 0, 0, 0, 0, 0] }), false);
  assert.equal(needsSafetyCard({ id: 'c', date: iso(), phq9: [3, 3, 3, 3, 2, 2, 2, 2, 0], gad7: [0, 0, 0, 0, 0, 0, 0] }), true);
  assert.equal(phqBand(10), 'moderate');
  assert.equal(gadBand(15), 'severe');
});

test('demo data: medicine–mood watch detects lower mood after dienogest', () => {
  const s = demoStore();
  const r = medMood(s.profile.meds[0], s.logs, s.checks);
  assert.equal(r.status, 'lower');
  assert.ok(r.before! > r.after!);
});

test('relief ranking orders by average pain drop', () => {
  const ev = [
    { id: '1', date: iso(), time: '10:00', method: 'rest' as const, detail: '', painBefore: 6, painAfter: 5 },
    { id: '2', date: iso(), time: '10:00', method: 'hotWaterBag' as const, detail: '', painBefore: 7, painAfter: 4 },
    { id: '3', date: iso(), time: '10:00', method: 'painkiller' as const, detail: '', painBefore: 8, painAfter: null },
  ];
  const st = reliefStats(ev);
  assert.equal(st[0].method, 'hotWaterBag');
  assert.equal(st.find((x) => x.method === 'painkiller')!.rated, 0);
});
