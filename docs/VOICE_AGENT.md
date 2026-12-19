# Iraa voice agent (Vapi)

Iraa is a real-time voice AI agent. Live speech recognition (Azure Speech through Vapi) feeds an open model on Groq (`openai/gpt-oss-120b`) as the brain. Iraa answers in an ElevenLabs voice, and the person can interrupt her at any time. She runs on Android, iPhone and the website with one code path:

```
App screen (src/app/(tabs)/iraa.tsx)
  └─ <VoiceAgent>  native: hidden WebView   |  web: hidden iframe
        └─ voice bridge page (src/voice/bridgeHtml.generated.ts = @vapi-ai/web bundled)
              └─ Vapi  ──  Azure STT (per language)  ──  Groq LLM  ──  ElevenLabs TTS
```

It works in Expo Go, development builds and store builds. No extra native module is needed.

## One-time setup (about 10 minutes)

1. Create an account at **dashboard.vapi.ai**. Free credit covers testing; add a card under Billing for launch.
2. Go to **API Keys** and copy the **Public key** and the **Private key**.
3. In `D:\IRAAVYA\.env` (copied from `.env.example`), add:
   ```
   EXPO_PUBLIC_VAPI_PUBLIC_KEY=<public key>
   VAPI_PRIVATE_KEY=<private key>
   ```
4. Create the assistant in your Vapi account:
   ```powershell
   npm run vapi:setup
   ```
   It prints `EXPO_PUBLIC_VAPI_ASSISTANT_ID=...`. Paste that line into `.env`.
5. Restart the app with `npx expo start --go --clear`, open **Iraa → Talk**, and tap **Talk to Iraa**.
6. For phone builds, add both `EXPO_PUBLIC_VAPI_*` values to EAS. For the website, add them to Vercel (see README).

To change the prompt, voice or model later, edit `scripts/vapi-setup.mjs` and run `npm run vapi:setup` again. Because the assistant ID is now in `.env`, the script updates the existing assistant instead of creating a new one.

## What Iraa can do in the app by voice

These run as client-side tools: the app executes them and saves the data on the phone only. The logic is in `src/voice/tools.ts`; the schemas are in `scripts/vapi-setup.mjs`.

| Say something like | Tool | What changes |
|---|---|---|
| "My pain is 7 and I'm bleeding heavily, I feel low" | `log_today` | Today's log: pain, bleeding (heavy adds a soaked pad to PBAC), mood, symptoms |
| "I started Visanne two months ago" | `add_medicine` | Medicine is added (library match, otherwise AI web lookup) and the mood watch is set |
| "My periods stopped since I started dienogest" | `set_periods_status` | Treatment mode: predictions turn off; bleed-free days and breakthrough bleeding are tracked |
| "I used a hot water bag, pain was 8" | `log_relief` | Relief entry; a reminder in 45 minutes to rate pain again |
| "My name is Priya, I have PCOS, my period started 3 days ago" | `update_profile` | Profile and period days |
| "Let's breathe together" / "show my report" | `open_screen` | Opens that screen |

## Languages

The app sends the speech-recognition language with each call (`src/voice/config.ts`):

- Azure supports English (IN, UK, US, AU), Hindi, Bengali, Telugu, Marathi, Tamil, Urdu, Gujarati, Kannada, Malayalam, Punjabi and Nepali directly.
- Odia, Assamese, Maithili and Konkani are recognised with the closest supported language: Hindi, Bengali, Hindi and Marathi respectively.
- Iraa is told to reply in the chosen language. ElevenLabs `eleven_flash_v2_5` speaks Hindi, Tamil and the other major languages from the same voice.

## Safety

- The system prompt forbids diagnosis and dose advice. It includes red-flag symptoms and gives Tele-MANAS 14416 and 112 for crisis.
- The app also checks every final user transcript on the phone (`isCrisis`). If anything is flagged, it shows the helpline card with call buttons straight away.
- Calls are not recorded (`artifactPlan.recordingEnabled: false`). Set `VAPI_HIPAA=true` to stop Vapi storing call data, if your Vapi plan includes it.

## Your own Iraa voice

The default voice is ElevenLabs "Sarah", a premade multilingual voice. To use a voice you designed in ElevenLabs:

1. Add your ElevenLabs API key in Vapi under **Integrations → ElevenLabs**.
2. Set `IRAA_VOICE_ID=<voice id>` in `.env`.
3. Run `npm run vapi:setup` again.

## Upgrading the SDK

```powershell
npm i -D @vapi-ai/web@latest
npm run build:voice-bridge
```
