// Server endpoints with a mocked AI provider (no network).
import { test } from 'node:test';
import assert from 'node:assert/strict';

process.env.AI_PROVIDER = 'groq';
process.env.GROQ_API_KEY = 'gsk_test';
process.env.INGEST_TOKEN = 'tok';

type Res = { code: number; body: unknown; headers: Record<string, string>; status(c: number): Res; json(b: unknown): Res; end(): Res; setHeader(k: string, v: string): void };
const mkRes = (): Res => {
  const r: Res = { code: 0, body: null, headers: {}, status(c) { r.code = c; return r; }, json(b) { r.body = b; return r; }, end() { return r; }, setHeader(k, v) { r.headers[k] = v; } };
  return r;
};
const req = (body: unknown, extra: Record<string, unknown> = {}) => ({ method: 'POST', headers: { 'x-forwarded-for': `1.1.1.${Math.random()}` }, body, ...extra });

let lastBody: any = null;
const realFetch = globalThis.fetch;
const mockReply = (content: string, executed?: unknown) => {
  globalThis.fetch = (async (_u: string, init: { body: string }) => {
    lastBody = JSON.parse(init.body);
    return { ok: true, status: 200, json: async () => ({ choices: [{ message: { content, executed_tools: executed } }] }), text: async () => '' };
  }) as unknown as typeof fetch;
};

test('chat uses Groq, strips crisis token, guards input', async () => {
  const { default: chat } = await import('../server/api/chat.js');
  mockReply('[CRISIS] You matter. Please call Tele-MANAS 14416.');
  const r = mkRes();
  await chat(req({ language: 'Hindi', messages: [{ role: 'user', content: 'hi' }] }), r);
  assert.equal(r.code, 200);
  assert.deepEqual(r.body, { reply: 'You matter. Please call Tele-MANAS 14416.', crisis: true });
  assert.equal(lastBody.model, 'openai/gpt-oss-120b');
  assert.equal(lastBody.messages[0].role, 'system');
  const bad = mkRes();
  await chat(req({ messages: [] }), bad);
  assert.equal(bad.code, 400);
  const get = mkRes();
  await chat({ ...req({}), method: 'GET' }, get);
  assert.equal(get.code, 405);
});

test('medicine lookup returns validated effects and sources', async () => {
  const { default: med } = await import('../server/api/medicine.js');
  mockReply(
    '```json\n{"recognised":true,"generic":"Ulipristal","brands":["Esmya"],"drugClass":"SPRM","usedFor":["fibroids"],"effects":["may_stop","mood","made_up"],"kind":"hormonal","summary":"x","seekHelp":"y","sources":["https://www.ema.europa.eu/a"]}\n```',
    [{ type: 'browser_search', name: 'browser.search', output: 'L4: 【0†Esmya EPAR†www.ema.europa.eu】 see https://dailymed.nlm.nih.gov/b' }],
  );
  const r = mkRes();
  await med(req({ name: 'Esmya', language: 'English' }), r);
  assert.equal(r.code, 200);
  const b = r.body as { effects: string[]; sources: string[]; kind: string };
  assert.deepEqual(b.effects, ['may_stop', 'mood']);
  assert.equal(b.kind, 'hormonal');
  assert.ok(b.sources.includes('https://dailymed.nlm.nih.gov/b'));
  assert.equal(lastBody.model, 'openai/gpt-oss-120b');
  assert.deepEqual(lastBody.tools, [{ type: 'browser_search' }]);
  assert.ok(b.sources.includes('https://www.ema.europa.eu'));
  assert.equal((r.body as { verified: boolean }).verified, true);
});

test('medicine answer without a real web search is marked unverified', async () => {
  const { default: med } = await import('../server/api/medicine.js');
  mockReply('{"recognised":true,"generic":"Guess","effects":["mood"],"kind":"hormonal","summary":"made up"}');
  const r = mkRes();
  await med(req({ name: 'Zzzmed', language: 'English' }), r);
  const b = r.body as { verified: boolean; effects: string[]; summary: string };
  assert.equal(b.verified, false);
  assert.deepEqual(b.effects, []);
  assert.equal(b.summary, '');
});

test('chat strips markdown and citation markers', async () => {
  const { default: chat } = await import('../server/api/chat.js');
  mockReply('Use a **heat pad**【1†L2-L3】 for 15 minutes.\n* Rest');
  const r = mkRes();
  await chat(req({ messages: [{ role: 'user', content: 'cramps' }] }), r);
  assert.equal((r.body as { reply: string }).reply, 'Use a heat pad for 15 minutes.\n• Rest');
});

test('busy primary model falls back to gpt-oss-20b; non-hormonal tags are cleaned', async () => {
  const { default: med } = await import('../server/api/medicine.js');
  const models: string[] = [];
  globalThis.fetch = (async (_u: string, init: { body: string }) => {
    const b = JSON.parse(init.body);
    models.push(b.model);
    if (b.model === 'openai/gpt-oss-120b') return { ok: false, status: 429, text: async () => 'rate limit', json: async () => ({}) };
    return { ok: true, status: 200, text: async () => '', json: async () => ({ choices: [{ message: { content: '{"recognised":true,"generic":"tranexamic acid","effects":["may_stop","clot","gi","bone"],"kind":"other","summary":"s"}', executed_tools: [{ type: 'browser_search' }] } }] }) };
  }) as unknown as typeof fetch;
  const r = mkRes();
  await med(req({ name: 'Tranexa', language: 'English' }), r);
  assert.deepEqual(models, ['openai/gpt-oss-120b', 'openai/gpt-oss-20b']);
  assert.deepEqual((r.body as { effects: string[] }).effects, ['clot', 'gi']);
});

test('rate limit and ingest auth', async () => {
  const { default: med } = await import('../server/api/medicine.js');
  mockReply('{"recognised":false,"effects":[],"summary":"s"}');
  const ip = { 'x-forwarded-for': '9.9.9.9' };
  let last = mkRes();
  for (let i = 0; i < 9; i++) {
    last = mkRes();
    await med({ method: 'POST', headers: ip, body: { name: 'abc' } }, last);
  }
  assert.equal(last.code, 429);
  const { default: ingest } = await import('../server/api/ingest.js');
  const noAuth = mkRes();
  await ingest(req({ deviceId: 'p', kind: 'patch', readings: [] }), noAuth);
  assert.equal(noAuth.code, 401);
  const ok = mkRes();
  await ingest(req({ deviceId: 'p', kind: 'patch', readings: [{ ts: '2026-12-19T10:00:00Z', metric: 'pelvic', value: 3 }, { ts: 'bad', metric: 'x', value: 1 }] }, { headers: { authorization: 'Bearer tok', 'x-forwarded-for': '2.2.2.2' } }), ok);
  assert.equal(ok.code, 202);
  assert.deepEqual(ok.body, { accepted: 1, rejected: 1, stored: false });
  globalThis.fetch = realFetch;
});
