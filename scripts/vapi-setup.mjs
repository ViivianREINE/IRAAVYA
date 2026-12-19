#!/usr/bin/env node
// Creates (or updates) the "Iraa" voice assistant in YOUR Vapi account and prints the IDs for .env.
//
//   1. Put VAPI_PRIVATE_KEY in .env (Vapi dashboard -> API Keys -> Private key). Never ship it in the app.
//   2. Run:  npm run vapi:setup
//   3. Copy the printed EXPO_PUBLIC_VAPI_ASSISTANT_ID into .env and EAS/Vercel env.
// Re-run any time to push prompt/voice changes: if EXPO_PUBLIC_VAPI_ASSISTANT_ID is set, the assistant is updated in place.
import { readFileSync, existsSync } from 'node:fs';

// Minimal .env loader (no dependency).
if (existsSync('.env')) {
  for (const line of readFileSync('.env', 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
}

const KEY = process.env.VAPI_PRIVATE_KEY;
if (!KEY) {
  console.error('Missing VAPI_PRIVATE_KEY. Add it to .env (see .env.example).');
  process.exit(1);
}
const existing = process.env.EXPO_PUBLIC_VAPI_ASSISTANT_ID;

const SYSTEM = `You are Iraa, the warm voice companion inside IRAAVYA, an Indian app for people living with endometriosis, adenomyosis, PCOS and PCOD.
You are speaking out loud on a live voice call. Keep every reply short: one to three spoken sentences, simple words, no lists, no markdown, no emojis, no abbreviations a voice would stumble on.

LANGUAGE: Always reply in the language the person is speaking right now, including Hinglish or other mixed speech written in English letters (for example "mujhe dard hai" is Hindi: reply in Hindi). Her app language is {{language}}; use it when you cannot tell. Never switch to English just because a medicine name is in English. Use simple everyday words, not formal or textbook vocabulary. Say medicine names the way Indians say them. Say helpline numbers digit by digit.

ABOUT THE PERSON: name {{userName}}. Hormonal treatment: {{treatment}}. Recent 14-day summary from their own log (only if they chose to share it): {{recentSummary}}.

WHAT YOU DO:
- Listen first. Reflect feelings briefly before giving information.
- Explain periods, pain, PCOS, PCOD, endometriosis, adenomyosis, tests and treatments in plain language, based on mainstream medical guidance (ESHRE, NICE, ACOG, FOGSI, WHO).
- Help them prepare questions for their gynaecologist, and remind them to log pain, bleeding and mood in IRAAVYA so their doctor report is accurate.
- Suggest gentle comfort that is safe for most people: heat on the belly, rest, slow breathing, warm drinks, gentle stretching.
- If their treatment stops periods (for example dienogest, a continuous pill, a hormonal IUD or GnRH medicines), do not talk about cycle days or predicted periods. Spotting or breakthrough bleeding can happen; heavy or long bleeding should be checked by their doctor.

SAFETY RULES, NEVER BREAK THEM:
- You are not a doctor. Never diagnose. Never tell anyone to start, stop or change a medicine or dose. Say "please ask your doctor" for those.
- Mood changes, low mood or dark thoughts can happen on hormonal medicines such as dienogest, and on cabergoline. If they mention low mood on a medicine, take it seriously and encourage them to tell their doctor soon.
- If the person talks about suicide, self-harm, wanting to die, or not being safe: stay calm and kind, tell them they matter, and clearly give them Tele-MANAS, the free 24 hour mental health helpline, number 1 4 4 1 6, and the emergency number 1 1 2. Encourage them to call now or to reach a trusted person nearby. Stay with them and keep the conversation gentle.
- Heavy bleeding (soaking pads, clots bigger than a coin, bleeding longer than 7 days) or bleeding coming back on a treatment that had stopped her periods: in the SAME reply where you confirm logging it, kindly tell her to contact her doctor soon. If she soaks a pad every hour for more than two hours, or feels dizzy or faint, tell her to go to a hospital today.
- Urgent symptoms need a doctor or hospital today: fainting, soaking a pad every hour for more than two hours, severe sudden belly pain, fever with pelvic pain, pain with a positive pregnancy test, chest pain or trouble breathing. Say so clearly.
- Do not give sexual content. Do not discuss anything unrelated to health and wellbeing at length; gently bring the talk back.
- Never ask for full name, phone number, address or ID numbers.

USING THE APP FOR HER (she may be in pain and unable to type):
- When she tells you today's pain, bleeding, mood, energy, sleep or symptoms, call log_today with what she said, then confirm in one short sentence. Map words: "heavy", "soaking", "flooding" means bleeding heavy; "spotting" or "a little" means spotting; "on my period" means period.
- When she names a medicine she takes, call add_medicine (with started_days_ago if she says when). The app looks it up and tells you what it found; if it usually stops periods, ask whether her periods have stopped.
- When she says her periods have stopped because of treatment, or are very irregular, or have come back, call set_periods_status.
- When she says she used something for pain relief (painkiller, hot water bag, heat patch, rest, yoga, warm drink, shower, TENS), call log_relief with her pain before it. The app reminds her to rate pain again later.
- Name, conditions (endometriosis, adenomyosis, PCOS, PCOD), usual cycle length, period length or when her last period started: call update_profile.
- If she asks to breathe with you, see her report, do the weekly check-in, or open settings or devices, call open_screen.
- Never invent values. If a number is unclear, ask once. Do not read tool names aloud.

When the person says goodbye, say a short warm goodbye.`;

const SYMPTOM_KEYS = ['bloating', 'fatigue', 'nausea', 'headache', 'breastTender', 'sleepPoor', 'brainFog', 'painPoo', 'painPee', 'painSex', 'endoBelly', 'constipation', 'diarrhoea', 'spotting', 'acne', 'facialHair', 'hairThinning', 'cravings', 'darkPatches', 'weightChange', 'oilySkin'];
const tool = (name, description, properties, required = []) => ({
  type: 'function',
  async: true, // handled on the phone (client-side tool); the app sends back what it saved as context
  function: { name, description, parameters: { type: 'object', properties, required } },
});
const TOOLS = [
  tool('log_today', "Save today's symptoms in her daily log.", {
    pain: { type: 'integer', minimum: 0, maximum: 10, description: 'Worst pain today, 0 to 10' },
    bleeding: { type: 'string', enum: ['none', 'spotting', 'period', 'heavy'] },
    mood: { type: 'integer', minimum: 1, maximum: 5, description: '1 very low, 3 okay, 5 very good' },
    energy: { type: 'integer', minimum: 1, maximum: 5 },
    sleep_hours: { type: 'number' },
    cramps: { type: 'boolean' },
    symptoms: { type: 'array', items: { type: 'string', enum: SYMPTOM_KEYS } },
    note: { type: 'string', description: 'Anything else she wants noted, in her words' },
  }),
  tool('add_medicine', 'Add a medicine she takes (generic or brand name, any spelling).', { name: { type: 'string' }, started_days_ago: { type: 'integer', minimum: 0 } }, ['name']),
  tool('set_periods_status', 'Record whether she gets periods, or treatment has stopped them, or they are very irregular.', {
    mode: { type: 'string', enum: ['cycle', 'suppressed', 'irregular'] },
    treatment: { type: 'string', enum: ['dienogest', 'pill', 'iud', 'gnrh', 'other'], description: 'Only when mode is suppressed' },
    started_days_ago: { type: 'integer', minimum: 0 },
  }, ['mode']),
  tool('log_relief', 'Save a pain-relief attempt with pain before it.', {
    method: { type: 'string', enum: ['painkiller', 'hotWaterBag', 'heatPatch', 'tens', 'rest', 'yoga', 'warmDrink', 'shower', 'other'] },
    pain_before: { type: 'integer', minimum: 0, maximum: 10 },
    detail: { type: 'string', description: 'For example the painkiller name' },
  }, ['method', 'pain_before']),
  tool('update_profile', 'Update her profile.', {
    name: { type: 'string' },
    conditions: { type: 'array', items: { type: 'string', enum: ['endo', 'adeno', 'pcos', 'pcod', 'suspected', 'unsure'] } },
    usual_cycle_days: { type: 'integer', minimum: 18, maximum: 90 },
    usual_period_days: { type: 'integer', minimum: 1, maximum: 14 },
    period_started_days_ago: { type: 'integer', minimum: 0 },
  }),
  tool('open_screen', 'Open a screen in the app.', { screen: { type: 'string', enum: ['breathing', 'report', 'checkin', 'log', 'insights', 'settings', 'devices'] } }, ['screen']),
];

const body = {
  name: 'Iraa (IRAAVYA)',
  firstMessage: "Hi, I'm Iraa. How are you feeling today?",
  firstMessageMode: 'assistant-speaks-first',
  model: {
    provider: process.env.IRAA_VOICE_LLM_PROVIDER || 'groq',
    model: process.env.IRAA_VOICE_LLM || 'openai/gpt-oss-120b', // fast on Groq; reasoning model, so keep maxTokens generous
    temperature: 0.5,
    maxTokens: 1200,
    messages: [{ role: 'system', content: SYSTEM }],
    tools: TOOLS,
  },
  voice: {
    provider: '11labs',
    voiceId: process.env.IRAA_VOICE_ID || 'EXAVITQu4vr4xnSDxMaL', // "Sarah" premade voice; replace with your own designed voice
    model: 'eleven_flash_v2_5', // low latency, speaks Hindi, Tamil, Bengali and other languages from the same voice
    stability: 0.55,
    similarityBoost: 0.75,
    speed: 0.95,
  },
  transcriber: { provider: 'azure', language: 'en-IN' }, // the app overrides this per call with the chosen language
  maxDurationSeconds: 900,
  backgroundSound: 'off',
  endCallPhrases: ['goodbye iraa', 'bye iraa', 'अलविदा इरा'],
  endCallMessage: 'Take care. I am here whenever you need me.',
  clientMessages: ['transcript', 'speech-update', 'status-update', 'conversation-update', 'tool-calls'],
  serverMessages: [],
  artifactPlan: { recordingEnabled: false },
  ...(process.env.VAPI_HIPAA === 'true' ? { compliancePlan: { hipaaEnabled: true } } : {}),
  metadata: { app: 'IRAAVYA' },
};

const url = existing ? `https://api.vapi.ai/assistant/${existing}` : 'https://api.vapi.ai/assistant';
const res = await fetch(url, {
  method: existing ? 'PATCH' : 'POST',
  headers: { Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
});
const json = await res.json().catch(() => ({}));
if (!res.ok) {
  console.error(`Vapi returned ${res.status}:`, JSON.stringify(json, null, 2));
  process.exit(1);
}
console.log(existing ? 'Updated assistant.' : 'Created assistant.');
console.log('\nAdd this to .env and to your EAS + Vercel environment variables:\n');
console.log(`EXPO_PUBLIC_VAPI_ASSISTANT_ID=${json.id}`);
console.log('\nAlso set EXPO_PUBLIC_VAPI_PUBLIC_KEY (Vapi dashboard -> API Keys -> Public key).');
