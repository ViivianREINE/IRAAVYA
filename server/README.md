# IRAAVYA companion server

A single serverless function that lets the app's companion, Iraa, answer with Claude while keeping the API key off the phone.

## Deploy (free tier is enough to start)

1. Create an Anthropic API key at console.anthropic.com (Settings → API keys).
2. In Vercel: **Add New → Project**, import this repository, and set **Root Directory** to `server`.
3. In the project's **Settings → Environment Variables**, add `AI_PROVIDER` = `groq` and `GROQ_API_KEY` = your key (free at console.groq.com). See `server/.env.example` for the optional settings.
4. Deploy. Your endpoint is `https://<project>.vercel.app/api/chat`.
5. In the app, put that URL in `app.json` → `expo.extra.chatUrl` (or set `EXPO_PUBLIC_CHAT_URL` in EAS environment variables) and rebuild.

Without a server the app still works: Iraa answers from a built-in offline knowledge base and always shows crisis help.

## Privacy
The function stores nothing. It forwards the last 12 messages, the chosen language and, only if the user switched it on, a short anonymous 14-day summary.

## Endpoints

| Endpoint | Purpose | Needs |
|---|---|---|
| `POST /api/chat` | Typed answers from Iraa | `ANTHROPIC_API_KEY` |
| `POST /api/medicine` | Researches a medicine the user added (AI + live web search) and returns effects, a summary in her language, warning signs and sources | `ANTHROPIC_API_KEY` (or `AI_PROVIDER=openai` / `xai` with that key) |
| `POST /api/ingest` | Wearable / sensor uploads (future) | `INGEST_TOKEN` |

All variables are listed in `server/.env.example`. In Vercel, set **Root Directory = `server`** for this project.
