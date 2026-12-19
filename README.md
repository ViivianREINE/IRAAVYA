# IRAAVYA

**Gentle care for your cycle, pain and heart.**
An AI-powered companion and tracker for women living with **endometriosis, adenomyosis, PCOS and PCOD**, in **15 Indian languages** and **English (Indian, British, American and Australian accents)**. The **Iraa voice agent** works for someone in too much pain to type: she can just talk.

Built with React Native and Expo (TypeScript). One codebase ships to **Android (Play Store), iPhone/iPad (App Store) and the web**. The website doubles as the backup if a store app is unavailable, and adapts to phone, tablet and laptop screens.

---

## Get the app

- **Android:** download the latest APK from [GitHub Releases](https://github.com/ViivianREINE/IRAAVYA/releases/latest), open it, and allow "Install unknown apps" if asked.
- **iPhone and iPad:** open [iraavya.vercel.app](https://iraavya.vercel.app) in Safari, tap **Share**, then **Add to Home Screen**. It opens full screen like an app.
- **Any computer:** use [iraavya.vercel.app](https://iraavya.vercel.app).

## What it does

| Area | Feature | Why it matters |
|---|---|---|
| Cycle | Cycle ring, phase, next period as a **range** when cycles vary by more than 7 days | PCOS cycles are often irregular; a fake exact date erodes trust |
| Bleeding | **PBAC** pictorial chart (pads, tampons/cups, clots, flooding) with a per-period score; ≥100 flagged as heavy | Validated tool (Higham 1990); "heavy" becomes a number a doctor can act on |
| Pain | 0–10 Numeric Rating Scale, pain type, location, missed-activity days | Standard endometriosis outcome measures (WERF EPHect) |
| Relief | Pain **before and after** each method (hot water bag, heat patch, TENS, painkiller, rest, yoga, warm drink, shower) with a reminder 45 min later; personal "what works" ranking | Turns trial-and-error into evidence for each woman |
| Symptoms | Condition-aware lists: endometriosis (dyschezia, dysuria, dyspareunia, endo belly) and PCOS (acne, hirsutism, hair thinning, acanthosis, cravings) | Shows only what is relevant |
| Mood | Daily mood faces + emotions, energy, sleep; **weekly PHQ-9 + GAD-7** | Validated, free-to-use screeners |
| Medicine–mood watch | Mood 21 days before vs up to 60 days after starting dienogest, cabergoline, pills, GnRH drugs, etc., plus PHQ-9 change | Depressed mood is a listed effect of progestins; cabergoline lists depression and impulse-control problems |
| Safety | PHQ-9 item 9 > 0 or severe score → immediate Tele-MANAS 14416 / 1-800-891-4416 / 112 card; crisis language detected **on the phone** in English and Indian languages before anything is sent | Safety pathway independent of the internet |
| Iraa voice agent | Real-time voice AI (Vapi: Azure speech recognition → Groq-hosted gpt-oss-120b → ElevenLabs voice), interruptible, live captions, in the chosen language. **Acts in the app by voice**: logs pain, bleeding, mood and symptoms, adds medicines, switches treatment mode, logs relief, opens screens | Someone in pain should not have to type |
| Iraa typed chat | Text chat with offline answers and crisis detection, online answers through the IRAAVYA server | Quiet places, low bandwidth |
| Treatment mode | For people whose periods are stopped by dienogest, a continuous pill, a hormonal IUD or GnRH medicines: no cycle predictions; day on treatment, bleed-free days, breakthrough bleeding in the last 30 days, heavy-bleeding warning | Amenorrhoea is expected on these treatments; a cycle tracker would be wrong |
| Medicine library | About 50 medicines for endometriosis, adenomyosis, PCOS/PCOD, pain, heavy bleeding and prolactin, with Indian and global brands and effect flags (stops periods, mood, impulse, bone, clot, pregnancy, dependence) | The app adapts to what she actually takes |
| Your own medicine | Any medicine not in the list is researched by AI with live web search of official labels and guidelines (Groq `gpt-oss-120b` with its built-in browser search by default; Claude, OpenAI or Grok configurable). Returns effects, a summary in her language, warning signs and sources; the app adapts. Offline: saved with mood watch on | Covers every brand and generic |
| Devices (ready for wearables) | Smartwatch, smart ring and IRAAVYA belly patch slots, a common reading format, provider interface, demo device with live readings, and `/api/ingest` for remote upload | Sensor integration plugs in without redesign |
| Calm corner | Animated slow / box breathing, 5-4-3-2-1 grounding, kind words for flares | Non-drug support during pain and anxiety |
| Doctor report | One-page PDF (pain, PBAC table, medicine–mood table, PHQ-9/GAD-7, relief ranking) via the Android share sheet | Makes a 7-minute appointment count |
| Privacy | All data on the phone (AsyncStorage). No accounts, ads or analytics. Optional anonymous 14-day summary to Iraa, off by default | Health data trust |

**Language switch:** a language button at the top of Today and onboarding, plus Settings. Every language, including English, is one tap away.

**Languages:** Hindi, Bengali, Telugu, Marathi, Tamil, Urdu (right-to-left), Gujarati, Kannada, Malayalam, Odia, Punjabi, Assamese, Maithili, Nepali, Konkani, plus English in Indian, UK, US and Australian variants. Voice input and output use the matching speech locale with fallbacks where a phone has no voice for that language (Odia → Hindi, Assamese → Bengali, Maithili/Nepali → Hindi, Konkani → Marathi).

---

## Project structure

```
src/
  app/                 Expo Router screens
    _layout.tsx        fonts, providers, animated intro, notification deep links
    onboarding.tsx     welcome → language → name & conditions → cycle → medicines → consent
    (tabs)/            Today · Log · Iraa · Mind · Insights (custom animated tab bar)
    checkin.tsx calm.tsx relief.tsx more.tsx report.tsx learn.tsx settings.tsx privacy.tsx
  components/          ui (animated primitives), charts, Art (original vector illustrations), Intro, icons
  i18n/                en.ts (master, 374 keys) + langs/*.ts (15 Indian languages) + accent variants
  lib/                 cycle (PBAC, predictions), mind (PHQ-9/GAD-7, med–mood), insights, companion,
                       crisis, voice, notify, report (PDF), db (on-device storage), demo
  state.tsx theme.ts
  voice/               Vapi voice agent: VoiceAgent (native WebView / web iframe), bridge page, tools, config
  lib/meds.ts          medicine library · lib/medlookup.ts (AI lookup) · lib/sensors.ts (wearables)
voice-bridge/          source of the voice bridge page (bundled by scripts/build-voice-bridge.mjs)
scripts/               vapi-setup.mjs (creates/updates the Iraa assistant), build-voice-bridge.mjs
server/                Vercel functions: /api/chat (Iraa text), /api/medicine (AI + web search), /api/ingest (wearables)
assets/brand/          icon, adaptive icon, splash, notification icon
assets/store/          Play feature graphic, 512 icon, 10 screenshots (1080×2160)
docs/                  Release guide, store listing, data safety, privacy policy (host with GitHub Pages)
tests/                 medical logic, language coverage, crisis detection
```

## Run it

```powershell
npm install
copy .env.example .env      # then fill it in (see "Environment variables")
npm test                    # 13 tests
npm run typecheck
npx expo start --go --clear # scan the QR with Expo Go on your phone; press w for the website
```

The whole app runs in Expo Go, including the Vapi voice agent. The only thing that needs a development or store build is the small mic button inside typed chat (on-device speech recognition).

## Environment variables

| Where | Variable | Required | What it is / where to get it |
|---|---|---|---|
| App (`.env` + EAS + Vercel website) | `EXPO_PUBLIC_API_URL` | For typed online answers and AI medicine lookup | URL of your deployed `server/` project, e.g. `https://iraavya-api.vercel.app` |
| App | `EXPO_PUBLIC_VAPI_PUBLIC_KEY` | For the voice agent | dashboard.vapi.ai → API Keys → Public key |
| App | `EXPO_PUBLIC_VAPI_ASSISTANT_ID` | For the voice agent | Printed by `npm run vapi:setup` |
| Laptop only | `VAPI_PRIVATE_KEY` | To run `npm run vapi:setup` | dashboard.vapi.ai → API Keys → Private key. Never put it in EAS or the app |
| Laptop only | `IRAA_VOICE_ID`, `IRAA_VOICE_LLM`, `VAPI_HIPAA` | Optional | ElevenLabs voice, voice model, HIPAA mode |
| Server (Vercel) | `AI_PROVIDER=groq`, `GROQ_API_KEY` | Yes | console.groq.com → API Keys (free tier) |
| Server | `ALLOWED_ORIGINS` | Recommended | Your website URL(s), comma-separated; phone apps are always allowed |
| Server | `GROQ_MODEL`, `RATE_LIMIT_PER_MIN` | Optional | Defaults: `openai/gpt-oss-120b`, 20 |
| Server | `ANTHROPIC_API_KEY` / `OPENAI_API_KEY` / `XAI_API_KEY` + `AI_MODEL` | Optional | Only if you switch `AI_PROVIDER` |
| Server | `INGEST_TOKEN` | Later | Long random string for wearable uploads |

Full comments are in [`.env.example`](.env.example) and [`server/.env.example`](server/.env.example). Voice setup: **[docs/VOICE_AGENT.md](docs/VOICE_AGENT.md)**.

## Build and release

**Free launch path (website for everyone + Android APK):** [docs/DEPLOY_FREE.md](docs/DEPLOY_FREE.md)


- **Android:** [docs/PLAY_STORE_RELEASE.md](docs/PLAY_STORE_RELEASE.md). Run `npm run build:apk` to test and `npm run build:aab` for the Play Store.
- **iPhone / iPad:** run `npm run build:ios` (needs an Apple Developer account, US$99/year), then `npm run submit:ios`.
- **Website (backup, same app):** import the repo in Vercel with **Root Directory = `/`**. `vercel.json` builds `npx expo export -p web` into `dist` with single-page rewrites. Add the three `EXPO_PUBLIC_*` variables in Vercel.
- **Server:** import the same repo in Vercel again as a second project with **Root Directory = `server`**, and add its variables.

Before every phone build, add the `EXPO_PUBLIC_*` values to EAS:

```powershell
npx eas-cli@latest env:create --name EXPO_PUBLIC_VAPI_PUBLIC_KEY --value "<key>" --environment production --visibility plaintext
```

Repeat for each variable and for the `preview` and `development` environments.

## Future scope: wearables and remote access

The sensor layer is in place: **[docs/SENSOR_INTEGRATION.md](docs/SENSOR_INTEGRATION.md)**. Adding a smartwatch (Health Connect / HealthKit), a smart ring or the IRAAVYA belly patch (Bluetooth LE) means writing one provider file. Remote access works through the website and `/api/ingest`. Cloud sync needs storage and sign-in when it is switched on.

## Medical sources

- PBAC: Higham JM, O'Brien PMS, Shaw RW. *BJOG* 1990.
- Endometriosis: ESHRE guideline 2022; WERF EPHect pain and symptom standards.
- PCOS: International Evidence-based PCOS Guideline 2023 (Rotterdam criteria).
- PHQ-9 / GAD-7: Spitzer, Kroenke, Williams et al.; free to use (Pfizer).
- Medicine library: see [docs/MEDICINES.md](docs/MEDICINES.md) (ESHRE 2022, NICE NG73, NICE TA1067, International PCOS Guideline 2023, FDA/EMA/CDSCO labels).
- Tele-MANAS, Ministry of Health and Family Welfare, Government of India.

IRAAVYA is not a medical device, does not diagnose and does not replace professional care.

## Before public release

- Have a native speaker review each language (medical wording especially), and replace PHQ-9/GAD-7 items with the officially validated translations where they exist.
- Have a gynaecologist and a mental-health professional review the Learn texts, Iraa's offline answers and the server prompt.
- If you collect data in a study, get Institutional Ethics Committee approval first.

## License

See [LICENSE](LICENSE).
