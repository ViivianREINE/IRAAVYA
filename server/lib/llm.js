// One helper for every AI call the server makes. Keys come only from server environment variables.
// AI_PROVIDER: "groq" (default, free tier), "anthropic", "openai" or "xai".
//   groq:      GROQ_MODEL (default openai/gpt-oss-120b). Research uses Groq's built-in browser_search tool
//              on that model, so answers come from live web pages; `searched` says whether a search really ran.
//   anthropic: Claude with the Anthropic web search tool.
const PROVIDER = (process.env.AI_PROVIDER || 'groq').toLowerCase();

const OPENAI_COMPAT = {
  groq: { url: 'https://api.groq.com/openai/v1/chat/completions', key: () => process.env.GROQ_API_KEY, model: () => process.env.GROQ_MODEL || process.env.AI_MODEL || 'openai/gpt-oss-120b' },
  openai: { url: 'https://api.openai.com/v1/chat/completions', key: () => process.env.OPENAI_API_KEY, model: () => process.env.AI_MODEL || 'gpt-5-mini' },
  xai: { url: 'https://api.x.ai/v1/chat/completions', key: () => process.env.XAI_API_KEY, model: () => process.env.AI_MODEL || 'grok-4' },
};

export function providerName() {
  return PROVIDER;
}

export function providerReady() {
  if (PROVIDER === 'anthropic') return !!process.env.ANTHROPIC_API_KEY;
  return !!OPENAI_COMPAT[PROVIDER]?.key();
}

// URLs in tool output: full links, plus the 【n†title†domain】 markers browser_search uses.
const urlsIn = (v) => {
  const s = JSON.stringify(v ?? '');
  const full = s.match(/https?:\/\/[^\s"'\\)<>\]】]+/g) || [];
  const marked = [...s.matchAll(/†([a-z0-9.-]+\.[a-z]{2,})】/gi)].map((m) => `https://${m[1]}`);
  return [...new Set([...full, ...marked])].filter((u) => !/exa\.ai\/search|api\.groq\.com/.test(u)).slice(0, 8);
};
/** Remove markdown emphasis and browser citation markers so text reads cleanly and aloud. */
export const tidy = (t) => String(t ?? '').replace(/【[^】]*】/g, '').replace(/\*\*(.+?)\*\*/g, '$1').replace(/^#+\s*/gm, '').replace(/^\s*[*-]\s+/gm, '• ').trim();

async function openaiCompat({ system, messages, maxTokens, webSearch }) {
  const p = OPENAI_COMPAT[PROVIDER];
  // Groq free tier limits tokens per minute per model, so a busy primary model falls back to a second one.
  const models = [p.model(), ...(PROVIDER === 'groq' ? [process.env.GROQ_FALLBACK_MODEL || 'openai/gpt-oss-20b'] : [])];
  let lastErr = null;
  for (const model of [...new Set(models)]) {
    const body = { model, max_completion_tokens: maxTokens, messages: [{ role: 'system', content: system }, ...messages] };
    if (PROVIDER === 'groq' && /gpt-oss/.test(model)) body.reasoning_effort = webSearch ? 'medium' : 'low';
    if (PROVIDER === 'groq' && webSearch) {
      body.tools = [{ type: 'browser_search' }];
      body.tool_choice = 'required';
    }
    const r = await fetch(p.url, { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${p.key()}` }, body: JSON.stringify(body) });
    if (!r.ok) {
      const t = await r.text().catch(() => '');
      console.error(`[ai] ${PROVIDER} ${model} ${r.status} ${t.slice(0, 200)}`);
      lastErr = new Error(`${PROVIDER} ${r.status}`);
      lastErr.status = r.status;
      if (r.status === 429 || r.status >= 500) continue; // try the fallback model
      throw lastErr;
    }
    const j = await r.json();
    const msg = j.choices?.[0]?.message ?? {};
    const tools = Array.isArray(msg.executed_tools) ? msg.executed_tools : [];
    return { text: String(msg.content ?? '').trim(), sources: webSearch ? urlsIn(tools) : [], searched: tools.some((x) => /search/.test(String(x.type || x.name))), model };
  }
  throw lastErr ?? new Error('AI unavailable');
}

async function anthropic({ system, messages, maxTokens, webSearch }) {
  const call = (withSearch) => {
    const body = { model: process.env.AI_MODEL || 'claude-haiku-5-5', max_tokens: maxTokens, system, messages };
    if (withSearch) body.tools = [{ type: process.env.WEB_SEARCH_TOOL || 'web_search_20250305', name: 'web_search', max_uses: 4 }];
    return fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': process.env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify(body),
    });
  };
  let r = await call(webSearch);
  if (!r.ok && webSearch && r.status === 400) r = await call(false);
  if (!r.ok) throw new Error(`anthropic ${r.status}`);
  const j = await r.json();
  const parts = j.content || [];
  const sources = webSearch ? urlsIn(parts.filter((c) => c.type !== 'text' || c.citations)) : [];
  return { text: parts.filter((c) => c.type === 'text').map((c) => c.text).join('\n').trim(), sources, searched: parts.some((c) => c.type === 'web_search_tool_result') };
}

/** Ask the model. Pass either `user` (one message) or `messages` (a conversation). */
export async function ask({ system, user, messages, maxTokens = 900, webSearch = false }) {
  const msgs = messages ?? [{ role: 'user', content: user }];
  return PROVIDER === 'anthropic' ? anthropic({ system, messages: msgs, maxTokens, webSearch }) : openaiCompat({ system, messages: msgs, maxTokens, webSearch });
}

/** Pull the first JSON object out of a model reply. */
export function parseJson(text) {
  const s = String(text).replace(/```json|```/g, '');
  const a = s.indexOf('{');
  const b = s.lastIndexOf('}');
  if (a < 0 || b < a) return null;
  try {
    return JSON.parse(s.slice(a, b + 1));
  } catch {
    return null;
  }
}

/* ---------- request guards ---------- */

const ALLOWED = (process.env.ALLOWED_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean);

/** CORS: if ALLOWED_ORIGINS is set, browsers from other websites are refused. Apps send no Origin and are allowed. */
export function cors(req, res) {
  const origin = req.headers.origin;
  const ok = !origin || !ALLOWED.length || ALLOWED.includes(origin);
  res.setHeader('Access-Control-Allow-Origin', ok && origin ? origin : ALLOWED[0] || '*');
  res.setHeader('Vary', 'Origin');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'no-store');
  return ok;
}

// Best-effort per-IP limit (per server instance). Protects the free AI quota from casual abuse.
const hits = new Map();
export function rateLimited(req, perMinute = Number(process.env.RATE_LIMIT_PER_MIN || 20)) {
  const ip = String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'x').split(',')[0].trim();
  const now = Date.now();
  const list = (hits.get(ip) || []).filter((t) => now - t < 60000);
  list.push(now);
  hits.set(ip, list);
  if (hits.size > 5000) hits.clear();
  return list.length > perMinute;
}

/** Shared guard: method, origin, rate limit. Returns true if the request was already answered. */
export function guard(req, res, { methods = ['POST'], limit } = {}) {
  const ok = cors(req, res);
  if (req.method === 'OPTIONS') return res.status(204).end(), true;
  if (!methods.includes(req.method)) return res.status(405).json({ error: `${methods.join(', ')} only` }), true;
  if (!ok) return res.status(403).json({ error: 'Origin not allowed' }), true;
  if (rateLimited(req, limit)) return res.status(429).json({ error: 'Too many requests, please wait a minute' }), true;
  return false;
}
