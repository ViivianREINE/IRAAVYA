# Put IRAAVYA online for everyone, free

| Who | How they get IRAAVYA | Cost to you |
|---|---|---|
| Anyone with a browser (laptop, Android, iPhone, tablet), anywhere | The website, `https://<your-site>.vercel.app` | Free (Vercel Hobby) |
| iPhone / iPad users | Open the website in Safari → Share → **Add to Home Screen**. It opens full-screen like an app, with the IRAAVYA icon | Free |
| Android users who want a real app | Download the **APK** from your GitHub Releases page (or the EAS link) and install it | Free (EAS free plan, GitHub) |
| Later: Play Store / App Store | `npm run build:aab` → Play Console; `npm run build:ios` → App Store | US$25 once (Play), US$99/year (Apple) |

## Service costs

| Service | Free allowance | What happens at the limit |
|---|---|---|
| Vercel Hobby | Website + API, generous free bandwidth for a launch | Upgrade only if traffic becomes very large |
| Groq | Free tier with per-minute and per-day request limits | Typed chat and medicine lookup return "try again" until the limit resets. The app still works offline |
| Vapi | Starting credit for voice minutes | Once the credit is used, add a card in Vapi or calls stop. Everything else in the app keeps working |
| Expo EAS | Free plan builds Android APKs (queue can take a while) | No cost |

## 1. Website + API (done through Vercel)

There are two Vercel projects from the same GitHub repo:

- **iraavya-api**: Root Directory `server`. Env:
  - `AI_PROVIDER=groq`
  - `GROQ_API_KEY`
  - `ALLOWED_ORIGINS=https://<your-site>.vercel.app`
- **iraavya**: Root Directory `/`. It uses `vercel.json` to build `npx expo export -p web`. Env:
  - `EXPO_PUBLIC_API_URL=https://iraavya-api.vercel.app`
  - `EXPO_PUBLIC_VAPI_PUBLIC_KEY`
  - `EXPO_PUBLIC_VAPI_ASSISTANT_ID`

Every `git push` to `main` redeploys both automatically.

To check the API, open `https://iraavya-api.vercel.app/api/health`. It should show `"aiReady": true`.

## 2. Lock the Vapi public key to your site (recommended)

1. In dashboard.vapi.ai, go to **API Keys** and edit the public key.
2. Under **Allowed origins**, add `https://<your-site>.vercel.app` and `https://iraavya.app`. The second one is the origin the phone app's voice bridge uses.

## 3. Android APK (free)

```powershell
cd D:\IRAAVYA
npx eas-cli@latest login                 # free Expo account
npx eas-cli@latest init                  # once; writes the projectId into app.json
npx eas-cli@latest env:create --name EXPO_PUBLIC_API_URL --value "https://iraavya-api.vercel.app" --environment preview --visibility plaintext
npx eas-cli@latest env:create --name EXPO_PUBLIC_VAPI_PUBLIC_KEY --value "<public key>" --environment preview --visibility plaintext
npx eas-cli@latest env:create --name EXPO_PUBLIC_VAPI_ASSISTANT_ID --value "<assistant id>" --environment preview --visibility plaintext
npm run build:apk
```

The build finishes with a download link. To share it:

1. On GitHub, open your repo → **Releases** → **Draft a new release**.
2. Tag `v1.0.0` and attach the `.apk`, then publish.
3. Share the release page link.

Android will ask the person to allow "Install unknown apps" for their browser. That is normal for apps from outside the Play Store.

## 4. Share it

- **Website (works on every phone):** `https://<your-site>.vercel.app`
- **Android app:** `https://github.com/ViivianREINE/IRAAVYA/releases/latest`
- **Privacy policy (needed for the stores later):** `https://viivianreine.github.io/IRAAVYA/privacy.html`. Turn it on in repo **Settings → Pages**: choose branch `main` and the `/docs` folder.
