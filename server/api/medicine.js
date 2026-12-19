// POST /api/medicine  { name, language }  ->  structured, sourced information about a medicine the person added.
// Used when a medicine is not in the app's built-in library, so the app can adapt (treatment mode, mood watch, warnings).
import { ask, guard, parseJson, providerReady, tidy } from '../lib/llm.js';

const EFFECTS = ['stops', 'may_stop', 'regulates', 'lighter', 'spotting', 'mood', 'impulse', 'bone', 'flushes', 'gi', 'dizzy', 'weight', 'clot', 'preg', 'dependence'];

const SYSTEM = `You are a careful clinical pharmacology assistant for IRAAVYA, a women's health tracking app for endometriosis, adenomyosis, PCOS and PCOD (users mostly in India, but worldwide).
ALWAYS search the web first for current, authoritative information: official product labels (FDA DailyMed, EMA SmPC, UK MHRA/eMC, CDSCO India), and guidelines (ESHRE, NICE, ACOG, FOGSI, International PCOS Guideline 2023). Prefer these over blogs.
Identify the medicine the user typed (it may be an Indian brand name or misspelled). Then answer ONLY with one JSON object, no other text:
{
 "recognised": true|false,
 "generic": "generic name(s) with strength if obvious",
 "brands": ["up to 4 brand names"],
 "drugClass": "short class name in English",
 "usedFor": ["short phrases in English"],
 "effects": [subset of ${JSON.stringify(EFFECTS)}],
 "kind": "hormonal"|"dopamine"|"painkiller"|"insulin"|"other",
 "summary": "2-3 plain sentences in LANGUAGE: what it is, how it may affect periods, pain and mood",
 "seekHelp": "1 sentence in LANGUAGE: which side effects mean she should contact her doctor soon",
 "sources": ["urls you relied on"]
}
Effect meanings: stops = periods usually stop; may_stop = periods often become very light or stop; regulates = can make cycles regular; lighter = reduces bleeding; spotting = breakthrough bleeding common; mood = depression/anxiety/mood change listed; impulse = compulsive urges listed; bone = bone density loss; flushes = hot flushes; gi = stomach upset; dizzy = dizziness/drowsiness; weight = weight change; clot = raises blood clot risk; preg = not for use in pregnancy or needs contraception; dependence = risk of dependence.
Rules: only include an effect if the label or guideline lists it. Never give doses or advise starting/stopping. If you cannot identify the medicine, set recognised false and explain in summary that she should check the spelling or ask her pharmacist.`;

export default async function handler(req, res) {
  if (guard(req, res, { limit: 8 })) return;
  if (!providerReady()) return res.status(500).json({ error: 'AI provider key missing on server' });
  const name = String(req.body?.name || '').trim().slice(0, 120);
  const language = String(req.body?.language || 'English').slice(0, 40);
  if (name.length < 2) return res.status(400).json({ error: 'name required' });
  try {
    const out = await ask({ system: SYSTEM.replaceAll('LANGUAGE', language), user: `Medicine typed by the user: "${name}". Search the web for its official label first. Reply language: ${language}.`, webSearch: true, maxTokens: 3000 });
    const j = parseJson(out.text);
    if (!j) return res.status(502).json({ error: 'Could not read AI answer' });
    // Safety: without a real web search the answer may be a guess. Tell the app it is unverified.
    if (!out.searched) return res.status(200).json({ recognised: false, verified: false, generic: name, brands: [], drugClass: '', usedFor: [], effects: [], kind: 'other', summary: '', seekHelp: '', sources: [] });
    const kind = ['hormonal', 'dopamine', 'painkiller', 'insulin', 'other'].includes(j.kind) ? j.kind : 'other';
    // Only hormonal medicines stop or regulate periods, or cause hot flushes and bone loss: drop those tags otherwise.
    const HORMONAL_ONLY = ['stops', 'may_stop', 'regulates', 'flushes', 'bone'];
    const effects = (Array.isArray(j.effects) ? j.effects : []).filter((e) => EFFECTS.includes(e) && (kind === 'hormonal' || !HORMONAL_ONLY.includes(e)));
    return res.status(200).json({
      recognised: !!j.recognised,
      verified: true,
      generic: String(j.generic || name).slice(0, 120),
      brands: (Array.isArray(j.brands) ? j.brands : []).map(String).slice(0, 4),
      drugClass: String(j.drugClass || '').slice(0, 80),
      usedFor: (Array.isArray(j.usedFor) ? j.usedFor : []).map(String).slice(0, 5),
      effects,
      kind,
      summary: tidy(j.summary).slice(0, 700),
      seekHelp: tidy(j.seekHelp).slice(0, 300),
      sources: [...new Set([...(Array.isArray(j.sources) ? j.sources : []), ...out.sources])].filter((u) => /^https?:\/\//.test(u)).slice(0, 6),
    });
  } catch (e) {
    if (e && e.status === 429) return res.status(429).json({ error: 'AI is busy, please try again in a minute' });
    return res.status(502).json({ error: 'AI lookup failed' });
  }
}
