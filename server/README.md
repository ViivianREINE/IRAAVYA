# IRAAVYA companion server

A single serverless function that lets the app's companion, Iraa, answer with Claude while keeping the API key off the phone.

## Deploy (free tier is enough to start)

1. Create an Anthropic API key at console.anthropic.com (Settings → API keys).
2. In Vercel: **Add New → Project**, import this repository, and set **Root Directory** to `server`.
3. In the project's **Settings → Environment Variables**, add `ANTHROPIC_API_KEY` = your key. Optional: `IRAA_MODEL` (default `claude-haiku-5-5`).
4. Deploy. Your endpoint is `https://<project>.vercel.app/api/chat`.
5. In the app, put that URL in `app.json` → `expo.extra.chatUrl` (or set `EXPO_PUBLIC_CHAT_URL` in EAS environment variables) and rebuild.

Without a server the app still works: Iraa answers from a built-in offline knowledge base and always shows crisis help.

## Privacy
The function stores nothing. It forwards the last 12 messages, the chosen language and, only if the user switched it on, a short anonymous 14-day summary.
