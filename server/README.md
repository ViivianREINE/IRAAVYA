# IRAAVYA server

Serverless functions on Vercel. They keep the AI key off the phone and the website.

| Endpoint | Purpose |
|---|---|
| `GET /api/health` | Shows whether the server is configured (never shows keys) |
| `POST /api/chat` | Typed answers from Iraa in the user's language; flags crisis replies |
| `POST /api/medicine` | Looks up a medicine the user added with a live web search (Groq `gpt-oss-120b` browser search), returning effects, a summary in her language, warning signs and sources. Answers that were not backed by a real search are marked `verified: false` and the app does not show them |
| `POST /api/ingest` | Wearable / sensor uploads (future; needs `INGEST_TOKEN`) |

## Deploy

1. In Vercel, go to **Add New → Project**, import the repo, and set **Root Directory** to `server`.
2. Add the environment variables from `server/.env.example`. The required ones are `AI_PROVIDER=groq` and `GROQ_API_KEY`.
3. Deploy, then open `/api/health`. It should show `"aiReady": true`.

Guards: a per-visitor rate limit, input size caps, and `ALLOWED_ORIGINS` (browser origin allowlist; phone apps are always allowed).

Privacy: nothing is stored. Chat forwards the last 12 messages, the language and, only if the user switched it on, a short anonymous 14-day summary. Medicine lookup sends only the medicine name and language.
