// GET /api/health — shows whether the server is configured (never shows key values).
import { guard, providerName, providerReady } from '../lib/llm.js';

export default function handler(req, res) {
  if (guard(req, res, { methods: ['GET'], limit: 60 })) return;
  res.status(200).json({ ok: true, app: 'IRAAVYA', provider: providerName(), aiReady: providerReady(), ingest: !!process.env.INGEST_TOKEN, time: new Date().toISOString() });
}
