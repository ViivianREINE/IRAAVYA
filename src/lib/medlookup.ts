// Adds a medicine the person names (typed or spoken) and works out how it should change the app.
// 1) Built-in library match (offline, instant). 2) Otherwise the IRAAVYA server researches it with AI + live web search.
import type { Medication } from './types';
import { matchMed, type Effect, type MedInfo } from './meds';
import { apiBase } from './companion';
import { iso, uid } from './dates';

export interface LookupResult {
  med: Medication;
  from: 'library' | 'ai' | 'unknown';
  info?: MedInfo;
  recognised: boolean;
  summary?: string;
  seekHelp?: string;
  sources?: string[];
}

export async function lookupMedicine(name: string, language: string, startDate = iso()): Promise<LookupResult> {
  const clean = name.trim();
  const lib = matchMed(clean);
  if (lib) {
    return {
      from: 'library',
      info: lib,
      recognised: true,
      med: { id: uid(), name: lib.name, libId: lib.id, kind: lib.kind, startDate, watchMood: lib.effects.includes('mood') || lib.effects.includes('impulse') || lib.kind === 'hormonal' },
    };
  }
  const base = apiBase();
  if (base) {
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 45000);
      const r = await fetch(`${base}/api/medicine`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: clean, language }),
        signal: ctrl.signal,
      });
      clearTimeout(timer);
      if (r.ok) {
        const j = (await r.json()) as { verified?: boolean; recognised: boolean; generic: string; effects: Effect[]; kind: Medication['kind']; summary: string; seekHelp: string; sources: string[] };
        if (j.verified === false) throw new Error('unverified'); // no live search happened: do not trust it
        // If the AI identified a medicine that is in the curated library, trust the library's checked effects.
        const known = j.recognised ? matchMed(j.generic) : null;
        if (known) {
          return {
            from: 'library',
            info: known,
            recognised: true,
            summary: j.summary,
            sources: j.sources,
            med: { id: uid(), name: `${clean} (${known.name})`, libId: known.id, kind: known.kind, startDate, watchMood: known.effects.includes('mood') || known.effects.includes('impulse') || known.kind === 'hormonal', aiSummary: [j.summary, j.seekHelp].filter(Boolean).join(' '), aiSources: j.sources },
          };
        }
        const label = j.recognised && j.generic && j.generic.toLowerCase() !== clean.toLowerCase() ? `${clean} (${j.generic})` : clean;
        return {
          from: 'ai',
          recognised: j.recognised,
          summary: j.summary,
          seekHelp: j.seekHelp,
          sources: j.sources,
          med: {
            id: uid(),
            name: label,
            kind: j.kind,
            startDate,
            effects: j.effects,
            watchMood: j.effects.includes('mood') || j.effects.includes('impulse') || j.kind === 'hormonal' || !j.recognised,
            aiSummary: [j.summary, j.seekHelp].filter(Boolean).join(' '),
            aiSources: j.sources,
          },
        };
      }
    } catch {
      /* offline: fall through */
    }
  }
  // Unknown and offline: keep it, and watch mood by default (safer).
  return { from: 'unknown', recognised: false, med: { id: uid(), name: clean, kind: 'other', startDate, watchMood: true } };
}
