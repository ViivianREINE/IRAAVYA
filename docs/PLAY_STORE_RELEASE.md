# Releasing IRAAVYA on Google Play

Everything below is done from your laptop in the project folder. No Android Studio is needed: Expo's cloud service (EAS) builds the app.

## 0. One-time accounts (≈ 30 min, ₹2,100 one-off)

1. **Expo account** (free): https://expo.dev/signup
2. **Google Play Console developer account**: https://play.google.com/console/signup, one-time fee of US$25. Choose **Personal** (or Organisation if RVCE/your startup will own it).
   - Personal accounts created after Nov 2023 must run a **closed test with at least 12 testers for 14 days** before production access. Plan this into your timeline.
   - Identity verification (PAN/Aadhaar-linked ID, address) takes 1–3 days.

## 1. Install and check

```bash
npm install
npm test
npm run typecheck
```

## 2. Link the project to EAS

```bash
npx eas-cli@latest login
npx eas-cli@latest init          # creates the project on expo.dev and writes projectId into app.json
```

## 3. Build a test APK and install it on your phone

```bash
npm run build:apk
```

When it finishes (10–20 min on the free tier queue), open the link on your Android phone and install. Test: onboarding, all languages, mic in Log and Iraa, voice replies, reminders, PDF report share, calm corner.

## 4. Build the Play Store bundle

```bash
npm run build:aab
```

EAS creates and stores your **upload keystore** automatically (keep "Let EAS manage it"). Download the `.aab` from the build page.

## 5. Create the app in Play Console

1. **Create app** → name `IRAAVYA`, default language English (India), App, Free.
2. **Store listing**: copy from [STORE_LISTING.md](STORE_LISTING.md). Upload:
   - App icon: `assets/store/playstore-icon-512.png`
   - Feature graphic: `assets/store/feature-graphic.png`
   - Phone screenshots: `assets/store/screenshots/*.png` (1080×2160)
   - Add translated listings for Hindi and other languages if you like (Play Console → Store listing → Manage translations).
3. **Privacy policy URL** (required for health apps): publish `docs/privacy.html` with GitHub Pages:
   GitHub repo → Settings → Pages → Branch `main`, folder `/docs` → Save. URL: `https://viivianreine.github.io/IRAAVYA/privacy.html`
4. **App content** section:
   - Privacy policy: the URL above.
   - Ads: **No**.
   - App access: **All functionality available without special access**.
   - Content rating questionnaire: Category "Health & Fitness / Reference"; answer **No** to violence, sexual content, gambling; **Yes** to "references to or discussions of self-harm or suicide in a supportive context" if asked (the app shows helplines). Expected rating: Everyone / 12+.
   - Target audience: **18 and over** (simplest for a health app; 13+ requires extra Families policy work).
   - **Health apps declaration**: select *Medical / Reproductive health, Mental health & wellbeing*. State that it is **not a medical device**.
   - **Data safety**: copy answers from [DATA_SAFETY.md](DATA_SAFETY.md).
   - Government apps: No. Financial features: No. News: No.
5. **Testing → Closed testing**: create a track, upload the `.aab`, add at least 12 testers (Google Group or email list), roll out. Ask testers to open the app on several days.
6. After 14 days: **Production → Create release** → upload the latest `.aab` → roll out to 100% (or staged 20%).

## 6. Updates

- Bump nothing by hand: `eas.json` has `autoIncrement` for versionCode.
- For JS-only fixes you can later add `expo-updates` and use `eas update`.

## 7. Optional: automatic upload

Create a Google Cloud service account with Play Console "Release manager" permission, save its JSON as `play-service-account.json` (git-ignored), then:

```bash
npm run submit:android
```

## Checklist before you press Publish

- [ ] Native-speaker review of each language
- [ ] Gynaecologist review of Learn texts and Iraa's offline answers
- [ ] Privacy policy URL live
- [ ] Iraa server deployed (or accept offline answers only)
- [ ] Tested on at least one low-end Android phone (2–3 GB RAM)
- [ ] Mic, notifications and PDF share tested on a real device
