// Iraa, the companion. Online: talks to IRAAVYA's own small server (server/api/chat.ts), which calls Claude.
// Offline (or before a server is set up): answers from a built-in, carefully written knowledge base.
// Safety first: crisis language is detected on the phone, before anything is sent, in English and Indian languages.
import Constants from 'expo-constants';
import type { Store } from './types';
import { periods, predict } from './cycle';
import { sum } from './mind';
import { reliefStats } from './insights';

export interface ChatMsg {
  role: 'user' | 'assistant';
  text: string;
  crisis?: boolean;
  offline?: boolean;
}

import { isCrisis } from './crisis';
export { isCrisis };

/** Base URL of the IRAAVYA server (the Vercel project in /server), e.g. https://iraavya-api.vercel.app */
export function apiBase(): string {
  const base = (process.env.EXPO_PUBLIC_API_URL || '').trim().replace(/\/+$/, '');
  if (base) return base;
  const chat = (process.env.EXPO_PUBLIC_CHAT_URL || (Constants.expoConfig?.extra as { chatUrl?: string } | undefined)?.chatUrl || '').trim();
  return chat.replace(/\/api\/chat\/?$/, '');
}

export function chatUrl(): string {
  const b = apiBase();
  return b ? `${b}/api/chat` : '';
}

/** A short, anonymous summary of the last 14 days, sent only if the user turned sharing on. */
export function summarise(store: Store): string {
  const last = store.logs.slice(-14);
  const pains = last.filter((l) => l.pain !== null).map((l) => l.pain!);
  const moods = last.filter((l) => l.mood !== null).map((l) => l.mood!);
  const ps = periods(store.logs);
  const p = predict(store.profile, store.logs);
  const rel = reliefStats(store.relief).filter((r) => r.rated).slice(0, 3);
  const chk = store.checks[store.checks.length - 1];
  return [
    `Conditions: ${store.profile.conditions.join(', ') || 'not set'}`,
    `Cycle day: ${p.cycleDay ?? 'unknown'}; typical cycle ${p.typical} days${p.variable ? ' (variable)' : ''}`,
    `Last 14 days: ${last.length} logs; pain avg ${pains.length ? (pains.reduce((a, b) => a + b, 0) / pains.length).toFixed(1) : 'n/a'}, max ${pains.length ? Math.max(...pains) : 'n/a'}; mood avg ${moods.length ? (moods.reduce((a, b) => a + b, 0) / moods.length).toFixed(1) : 'n/a'} of 5`,
    `Last period PBAC: ${ps.length ? ps[ps.length - 1].pbac : 'n/a'}`,
    `Medicines: ${store.profile.meds.map((m) => `${m.name} since ${m.startDate}`).join('; ') || 'none'}`,
    `Relief that helped most: ${rel.map((r) => `${r.method} (-${r.avgDrop.toFixed(1)})`).join(', ') || 'n/a'}`,
    chk ? `Latest PHQ-9 ${sum(chk.phq9)}, GAD-7 ${sum(chk.gad7)}` : '',
  ]
    .filter(Boolean)
    .join('\n');
}

export async function askIraa(history: ChatMsg[], langName: string, summary?: string): Promise<ChatMsg> {
  const last = history[history.length - 1]?.text ?? '';
  const url = chatUrl();
  if (url) {
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 25000);
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          language: langName,
          summary: summary ?? null,
          messages: history.slice(-12).map((m) => ({ role: m.role, content: m.text })),
        }),
        signal: ctrl.signal,
      });
      clearTimeout(timer);
      if (res.ok) {
        const j = (await res.json()) as { reply?: string; crisis?: boolean };
        if (j.reply) return { role: 'assistant', text: j.reply, crisis: j.crisis || isCrisis(last) };
      }
    } catch {
      /* fall through to offline */
    }
  }
  return { role: 'assistant', text: offlineAnswer(last), offline: true };
}

/* ---------- offline knowledge base (English; short, careful, non-diagnostic) ---------- */
const KB: { re: RegExp; a: string }[] = [
  {
    re: /(why|kyun|क्यों).*(pain|painful|hurt|दर्द)|period pain|cramp|ऐंठन/i,
    a: 'Period pain happens when the womb tightens to shed its lining, driven by chemicals called prostaglandins. With endometriosis or adenomyosis, tissue outside or inside the womb muscle also bleeds and inflames, so pain can be much stronger, last longer, and reach the back, legs or bowel. Pain that stops you from daily life is not "normal" and deserves a doctor\'s attention. What helps many people: heat on the lower belly, an anti-inflammatory painkiller started early (if your doctor says it is safe for you), gentle stretching, and rest. Logging pain before and after each method in IRAAVYA shows what works for you.',
  },
  {
    re: /(crav|sugar|sweet|मीठ|tala?b)/i,
    a: 'PCOS is often linked with insulin resistance, which can make sugar cravings stronger. Gentle things that help many people: eat protein and fibre at each meal (dal, eggs, paneer, sprouts, vegetables), do not skip breakfast, pair fruit with nuts, walk for 10 minutes after meals, and sleep enough, because poor sleep raises cravings. Cravings are not a lack of willpower. If they feel out of control, a doctor or dietitian can help.',
  },
  {
    re: /(low|sad|depress|mood|उदास|मन).*(medic|pill|tablet|dienogest|dynogest|visanne|cabergoline|दवा)|(medic|dienogest|dynogest|cabergoline|दवा).*(low|sad|mood|उदास)/i,
    a: 'Thank you for telling me. Low mood is a known possible side effect of some hormone medicines, including progestins like dienogest, and cabergoline can affect mood and urges too. You are not imagining it. Please talk to the doctor who prescribed it soon: there are often other options, and they need to know. Do not stop the medicine suddenly on your own. Your Medicine and mood watch in the Mind tab and the doctor report can show them the change clearly. If you ever have thoughts of hurting yourself, call Tele-MANAS 14416 any time.',
  },
  {
    re: /(explain|tell|describe|समझा).*(doctor|डॉक्टर)|doctor.*(believe|listen)|appointment/i,
    a: 'Doctors listen best to clear, specific facts. Try: how many days a month pain stops you from college or work, your worst pain from 0 to 10, where it hurts (deep pelvis, back, bowel, during sex), how many pads you soak, and what painkillers you tried and how much they helped. The IRAAVYA doctor report puts all of this on one page. You can say: "This pain is affecting my life and I would like it investigated for endometriosis or adenomyosis."',
  },
  {
    re: /(what is|kya hai|क्या है).*(endo)|endometriosis/i,
    a: 'Endometriosis is a long-term condition where tissue similar to the womb lining grows outside the womb, often on the ovaries, pelvic lining or bowel. It can cause very painful periods, pain during sex, pain with bowel movements or urination, heavy bleeding, tiredness and sometimes difficulty getting pregnant. It often takes years to diagnose. Treatment can include pain relief, hormone medicines and sometimes surgery, chosen with your gynaecologist.',
  },
  {
    re: /pcos|pcod|polycystic/i,
    a: 'PCOS (often called PCOD in India) is a common hormone condition. It is diagnosed when two of these are present: irregular or absent periods, signs of higher androgens such as acne, extra facial hair or hair thinning, and many small follicles on ultrasound. It is linked with insulin resistance. Regular movement, enough sleep, balanced meals and, when needed, medicines like metformin or hormonal treatment can help. A doctor can tailor this for you.',
  },
  {
    re: /heavy|clot|flood|soak|भारी|थक्क/i,
    a: 'Heavy bleeding means things like soaking a pad every 1 to 2 hours, passing clots bigger than a coin, leaking through clothes, or bleeding more than 7 days. Your PBAC score in IRAAVYA turns this into a number; 100 or more in a period suggests heavy bleeding. It can cause low iron, so tiredness and breathlessness matter. If you soak a pad every hour for several hours or feel faint, see a doctor the same day.',
  },
  {
    re: /(late|missed|irregular|delay).*(period)|period.*(late|missed|irregular)/i,
    a: 'Irregular or late periods are common with PCOS, stress, weight change, thyroid problems and some medicines. If there is any chance of pregnancy, a home pregnancy test is a sensible first step. If you go more than 90 days without a period, or have fewer than 8 periods a year, please see a doctor.',
  },
  {
    re: /sleep|insomnia|नींद/i,
    a: 'Pain, hormones and worry can all disturb sleep. Small things help: the same bedtime every night, a warm shower or hot water bag before bed, screens away for 30 minutes, and a slow breathing round in the Calm corner. If pain wakes you most nights, tell your doctor, because it is part of your symptoms.',
  },
  {
    re: /breath|anxious|anxiety|panic|घबरा|चिंता/i,
    a: 'Let us slow down together. Breathe in through your nose for 4, hold for 2, and breathe out slowly for 6. Do that five times. Your breath out should be longer than your breath in. The Calm corner in the Mind tab will guide you with a gentle moving circle. You are safe in this moment.',
  },
];

export function offlineAnswer(text: string): string {
  if (isCrisis(text)) return '__CRISIS__';
  for (const k of KB) if (k.re.test(text)) return k.a;
  return "I am here with you. I can explain period pain, endometriosis, adenomyosis, PCOS or PCOD, heavy bleeding, mood changes with medicines, sleep, or how to talk to your doctor. You can also tell me how you are feeling today. (I am answering offline right now, so my replies are short.)";
}
