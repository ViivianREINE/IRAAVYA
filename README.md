# IRAAVYA

**Gentle care for your cycle, pain and heart.**
A private, beautifully calm Android app for women living with **endometriosis, adenomyosis, PCOS and PCOD**, in **15 Indian languages** and **English (Indian, British, American and Australian accents)**.

Built with React Native + Expo (TypeScript). Ships to the Google Play Store as an Android App Bundle through EAS Build.

---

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
| Iraa (companion) | Chat **and voice agent**: speak in your language, Iraa replies and reads it aloud in the chosen accent | Low-literacy and hands-free friendly |
| Calm corner | Animated slow / box breathing, 5-4-3-2-1 grounding, kind words for flares | Non-drug support during pain and anxiety |
| Doctor report | One-page PDF (pain, PBAC table, medicine–mood table, PHQ-9/GAD-7, relief ranking) via the Android share sheet | Makes a 7-minute appointment count |
| Privacy | All data on the phone (AsyncStorage). No accounts, ads or analytics. Optional anonymous 14-day summary to Iraa, off by default | Health data trust |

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
server/                Tiny Vercel function for Iraa (keeps the AI key off the phone)
assets/brand/          icon, adaptive icon, splash, notification icon
assets/store/          Play feature graphic, 512 icon, 10 screenshots (1080×2160)
docs/                  Release guide, store listing, data safety, privacy policy (host with GitHub Pages)
tests/                 medical logic, language coverage, crisis detection
```

## Run it

```bash
npm install
npm test            # 8 tests: PBAC, cycles, PHQ-9 safety, med–mood, relief, 15-language coverage, crisis detection
npm run typecheck
npx expo start      # press "w" for web preview, or scan with a development build on Android
```

Voice, notifications and PDF sharing need a real Android build (they are partly limited in the web preview).

## Build and release

See **[docs/PLAY_STORE_RELEASE.md](docs/PLAY_STORE_RELEASE.md)** for the full step-by-step (Expo account → EAS build → Play Console → internal testing → production).

Quick version:

```bash
npx eas-cli@latest login
npx eas-cli@latest init                 # links the project, adds projectId to app.json
npm run build:apk                       # installable APK to test on your phone
npm run build:aab                       # Android App Bundle for Play Store
```

## Iraa online (optional)

Iraa works offline with a built-in knowledge base and always shows crisis help. For full multilingual answers, deploy `server/` (see [server/README.md](server/README.md)) and put the URL in `app.json → expo.extra.chatUrl`.

## Medical sources

- PBAC: Higham JM, O'Brien PMS, Shaw RW. *BJOG* 1990.
- Endometriosis: ESHRE guideline 2022; WERF EPHect pain and symptom standards.
- PCOS: International Evidence-based PCOS Guideline 2023 (Rotterdam criteria).
- PHQ-9 / GAD-7: Spitzer, Kroenke, Williams et al.; free to use (Pfizer).
- Dienogest and cabergoline prescribing information (mood and psychiatric adverse effects).
- Tele-MANAS, Ministry of Health and Family Welfare, Government of India.

IRAAVYA is not a medical device, does not diagnose and does not replace professional care.

## Before public release

- Have a native speaker review each language (medical wording especially), and replace PHQ-9/GAD-7 items with the officially validated translations where they exist.
- Have a gynaecologist and a mental-health professional review the Learn texts, Iraa's offline answers and the server prompt.
- If you collect data in a study, get Institutional Ethics Committee approval first.

## License

See [LICENSE](LICENSE).
