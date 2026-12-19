// One small helper for every AI call the server makes.
// Provider is chosen with AI_PROVIDER: "anthropic" (default, Claude with live web search),
// "openai" (OpenAI) or "xai" (Grok). Keys come only from server environment variables.
const PROVIDER = (process.env.AI_PROVIDER || 'anthropic').toLowerCase();

export function providerReady() {
  if (PROVIDER === 'openai') return !!process.env.OPENAI_API_KEY;
  if (PROVIDER === 'xai') return !!process.env.XAI_API_KEY;
  return !!process.env.ANTHROPIC_API_KEY;
}

/** Ask the model. `webSearch` lets Claude search the live web (Anthropic web search tool) before answering. */
export async function ask({ system, user, maxTokens = 900, webSearch = false }) {
  if (PROVIDER === 'openai' || PROVIDER === 'xai') {
    const xai = PROVIDER === 'xai';
    const r = await fetch(xai ? 'https://api.x.ai/v1/chat/completions' : 'https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${xai ? process.env.XAI_API_KEY : process.env.OPENAI_API_KEY}` },
      body: JSON.stringify({
        model: process.env.AI_MODEL || (xai ? 'grok-4' : 'gpt-5-mini'),
        max_completion_tokens: maxTokens,
        messages: [
          { role: 'system', content: system },
          { role: 'user', content: user },
        ],
      }),
    });
    if (!r.ok) throw new Error(`${PROVIDER} ${r.status}`);
    const j = await r.json();
    return { text: j.choices?.[0]?.message?.content ?? '', sources: [] };
  }

  const call = async (withSearch) => {
    const body = {
      model: process.env.AI_MODEL || process.env.IRAA_MODEL || 'claude-haiku-5-5',
      max_tokens: maxTokens,
      system,
      messages: [{ role: 'user', content: user }],
    };
    if (withSearch) body.tools = [{ type: process.env.WEB_SEARCH_TOOL || 'web_search_20250305', name: 'web_search', max_uses: 4 }];
    return fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': process.env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify(body),
    });
  };
  let r = await call(webSearch);
  if (!r.ok && webSearch && r.status === 400) r = await call(false); // web search not enabled on this key: answer from model knowledge
  if (!r.ok) throw new Error(`anthropic ${r.status}`);
  const j = await r.json();
  const parts = j.content || [];
  const text = parts.filter((c) => c.type === 'text').map((c) => c.text).join('\n').trim();
  const sources = [];
  for (const c of parts) {
    if (c.type === 'web_search_tool_result' && Array.isArray(c.content)) for (const x of c.content) if (x.url) sources.push(x.url);
    if (c.type === 'text' && Array.isArray(c.citations)) for (const x of c.citations) if (x.url) sources.push(x.url);
  }
  return { text, sources: [...new Set(sources)].slice(0, 6) };
}

/** Pull the first JSON object out of a model reply. */
export function parseJson(text) {
  const s = text.replace(/```json|```/g, '');
  const a = s.indexOf('{');
  const b = s.lastIndexOf('}');
  if (a < 0 || b < a) return null;
  try {
    return JSON.parse(s.slice(a, b + 1));
  } catch {
    return null;
  }
}

export function cors(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
}
