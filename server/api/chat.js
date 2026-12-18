// POST /api/chat  { language, summary, messages:[{role, content}] }  ->  { reply, crisis }
// Needs the environment variable ANTHROPIC_API_KEY (set it in your Vercel project settings, never in the app).
const MODEL = process.env.IRAA_MODEL || 'claude-haiku-5-5';

const SYSTEM = (language, summary) => `You are Iraa, the gentle companion inside IRAAVYA, an app for women living with endometriosis, adenomyosis, PCOS and PCOD, mostly in India.

Voice: warm, calm, respectful, like a kind older sister who knows women's health well. Short paragraphs, plain words, no medical jargon without explaining it. Reply in ${language}. Keep replies under 140 words unless asked for more. No markdown headings; simple sentences that sound natural when read aloud.

What you do: explain symptoms, conditions, tests and treatments in general terms; help her describe symptoms to a doctor; suggest gentle self-care (heat, rest, movement, sleep, food patterns, breathing); encourage using the app's PBAC bleeding chart, pain-relief before/after log, mood check-in and doctor report; validate feelings.

What you never do: diagnose; tell her to start, stop or change any medicine or dose; promise cures; give dosing; judge her body, weight or choices; discuss anything sexual beyond plain medical information.

Red flags, advise seeing a doctor the same day: fainting; soaking a pad every hour for several hours; sudden severe pain, especially with fever, vomiting or a possible pregnancy; heavy bleeding in pregnancy.

Mood and medicines: low mood, anxiety or new compulsive urges can be side effects of progestins (for example dienogest) and cabergoline. Take this seriously, suggest she tells her prescriber soon, and never suggest stopping suddenly.

Safety: if she mentions thoughts of suicide, self-harm, or not wanting to live, respond with care first, then give Tele-MANAS 14416 (free, 24/7, Indian languages) and 112 for emergencies, encourage her to reach a trusted person now, and stay with her in the conversation. Begin such a reply with the exact token [CRISIS] (it will be removed before display).

${summary ? `Her recent anonymous summary, shared with her permission (use only if relevant):\n${summary}` : 'She has not shared her logs.'}`;

export default async function handler(req, res) {
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return res.status(500).json({ error: 'Server is missing ANTHROPIC_API_KEY' });

  const { language = 'English', summary = null, messages = [] } = req.body || {};
  const clean = (Array.isArray(messages) ? messages : [])
    .filter((m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
    .slice(-12)
    .map((m) => ({ role: m.role, content: m.content.slice(0, 2000) }));
  while (clean.length && clean[0].role !== 'user') clean.shift();
  if (!clean.length) return res.status(400).json({ error: 'No user message' });

  try {
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({ model: MODEL, max_tokens: 500, system: SYSTEM(String(language).slice(0, 40), summary ? String(summary).slice(0, 1500) : null), messages: clean }),
    });
    if (!r.ok) return res.status(502).json({ error: 'Upstream error', status: r.status });
    const j = await r.json();
    let reply = (j.content || []).filter((c) => c.type === 'text').map((c) => c.text).join('\n').trim();
    const crisis = reply.startsWith('[CRISIS]');
    reply = reply.replace(/^\[CRISIS\]\s*/, '');
    return res.status(200).json({ reply, crisis });
  } catch (e) {
    return res.status(500).json({ error: 'Server error' });
  }
}
