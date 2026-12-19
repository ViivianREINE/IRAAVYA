// POST /api/ingest — future wearable / sensor upload endpoint (smartwatch, smart ring, IRAAVYA belly patch).
// Contract: docs/SENSOR_INTEGRATION.md. Body: { deviceId, kind, readings: [{ ts, metric, value }] }
// Auth: "Authorization: Bearer <INGEST_TOKEN>" (set INGEST_TOKEN on the server). Today this validates and
// acknowledges uploads; plug in storage (e.g. Supabase/Postgres) when remote sync is switched on.
import { cors } from '../lib/llm.js';

const METRICS = ['skinTemp', 'heartRate', 'hrv', 'sleep', 'steps', 'spo2', 'pelvic'];
const KINDS = ['watch', 'ring', 'patch'];

export default async function handler(req, res) {
  cors(res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  const token = process.env.INGEST_TOKEN;
  if (!token) return res.status(503).json({ error: 'Ingest not enabled (INGEST_TOKEN not set)' });
  if ((req.headers.authorization || '') !== `Bearer ${token}`) return res.status(401).json({ error: 'Unauthorised' });
  const { deviceId, kind, readings } = req.body || {};
  if (typeof deviceId !== 'string' || !deviceId || !KINDS.includes(kind) || !Array.isArray(readings)) return res.status(400).json({ error: 'deviceId, kind and readings[] required' });
  const ok = [];
  const rejected = [];
  for (const r of readings.slice(0, 5000)) {
    const valid = r && typeof r.ts === 'string' && !Number.isNaN(Date.parse(r.ts)) && METRICS.includes(r.metric) && typeof r.value === 'number' && Number.isFinite(r.value);
    (valid ? ok : rejected).push(r);
  }
  return res.status(202).json({ accepted: ok.length, rejected: rejected.length, stored: false });
}
