// Wearable / sensor integration layer (future scope: smartwatch, smart ring, IRAAVYA belly patch).
// Every device talks to the app through one small interface (SensorProvider) and produces the same
// SensorReading records, so adding a real device later means writing one provider, not changing screens.
// See docs/SENSOR_INTEGRATION.md for the data contract, BLE plan and the server ingest endpoint.
import AsyncStorage from '@react-native-async-storage/async-storage';

export type DeviceKind = 'watch' | 'ring' | 'patch';
export type Metric = 'skinTemp' | 'heartRate' | 'hrv' | 'sleep' | 'steps' | 'spo2' | 'pelvic';

export const METRIC_UNIT: Record<Metric, string> = {
  skinTemp: '°C', // wrist/finger skin temperature (cycle phase shifts ~0.3 °C after ovulation)
  heartRate: 'bpm', // resting heart rate (often rises in the luteal phase and with pain)
  hrv: 'ms', // heart-rate variability RMSSD (drops with stress, pain and poor sleep)
  sleep: 'h',
  steps: 'steps',
  spo2: '%',
  pelvic: 'index', // belly-patch pelvic muscle activity / cramp intensity, 0–100 (EndoSense research prototype)
};

export interface SensorReading {
  ts: string; // ISO 8601 timestamp
  metric: Metric;
  value: number;
  deviceId: string;
  source: 'demo' | 'ble' | 'healthconnect' | 'healthkit' | 'cloud';
}

export interface DeviceInfo {
  id: string;
  kind: DeviceKind;
  name: string;
  provider: string;
  connectedAt: string;
}

/** Implement this for each real device or platform (Bluetooth LE patch, Health Connect, HealthKit, vendor cloud). */
export interface SensorProvider {
  id: string;
  label: string;
  kinds: DeviceKind[];
  metrics: Metric[];
  available(): Promise<boolean>;
  connect(kind: DeviceKind): Promise<DeviceInfo>;
  disconnect(deviceId: string): Promise<void>;
  /** Readings since a timestamp (pull model). Push-style devices can call `saveReadings` directly. */
  read(device: DeviceInfo, sinceISO: string): Promise<SensorReading[]>;
}

/* ---------- demo provider: realistic simulated data so the full flow can be shown and tested today ---------- */
function rnd(seed: number) {
  const x = Math.sin(seed) * 10000;
  return x - Math.floor(x);
}

export const DemoProvider: SensorProvider = {
  id: 'demo',
  label: 'Demo device',
  kinds: ['watch', 'ring', 'patch'],
  metrics: ['skinTemp', 'heartRate', 'hrv', 'sleep', 'steps', 'spo2', 'pelvic'],
  async available() {
    return true;
  },
  async connect(kind) {
    return { id: `demo-${kind}`, kind, name: kind === 'patch' ? 'EndoSense patch (demo)' : kind === 'ring' ? 'Smart ring (demo)' : 'Smartwatch (demo)', provider: 'demo', connectedAt: new Date().toISOString() };
  },
  async disconnect() {},
  async read(device, sinceISO) {
    const out: SensorReading[] = [];
    const now = Date.now();
    const since = Math.max(new Date(sinceISO).getTime(), now - 7 * 864e5);
    const metrics: Metric[] = device.kind === 'patch' ? ['pelvic', 'skinTemp'] : device.kind === 'ring' ? ['skinTemp', 'heartRate', 'hrv', 'sleep', 'spo2'] : ['heartRate', 'hrv', 'steps', 'sleep', 'spo2'];
    for (let t = since - (since % 36e5) + 36e5; t <= now; t += 36e5) {
      const h = new Date(t).getHours();
      const seed = t / 36e5;
      for (const metric of metrics) {
        let value: number;
        switch (metric) {
          case 'skinTemp': value = 33.4 + 0.4 * Math.sin(seed / 120) + rnd(seed) * 0.2; break;
          case 'heartRate': value = (h < 7 ? 58 : 72) + rnd(seed + 1) * 10; break;
          case 'hrv': value = (h < 7 ? 52 : 38) + rnd(seed + 2) * 12; break;
          case 'spo2': value = 96 + rnd(seed + 3) * 3; break;
          case 'pelvic': value = Math.max(0, 22 + 30 * Math.sin(seed / 9) + rnd(seed + 4) * 15); break;
          case 'steps': value = h >= 8 && h <= 21 ? Math.round(200 + rnd(seed + 5) * 700) : 0; break;
          case 'sleep': if (h !== 7) continue; value = 6 + rnd(seed + 6) * 2; break;
        }
        out.push({ ts: new Date(t).toISOString(), metric, value: Math.round(value * 10) / 10, deviceId: device.id, source: 'demo' });
      }
    }
    return out;
  },
};

/** Registry: add real providers here as they are built (e.g. BleEndoSenseProvider, HealthConnectProvider). */
export const PROVIDERS: SensorProvider[] = [DemoProvider];

/* ---------- local storage (kept separate from the daily log store; capped to the last 30 days) ---------- */
const KEY = 'iraavya.sensors.v1';
interface SensorStore {
  devices: DeviceInfo[];
  readings: SensorReading[];
  lastSync: Record<string, string>;
}

export async function loadSensors(): Promise<SensorStore> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (raw) return JSON.parse(raw) as SensorStore;
  } catch {
    /* ignore */
  }
  return { devices: [], readings: [], lastSync: {} };
}

export async function saveSensors(s: SensorStore) {
  const cutoff = new Date(Date.now() - 30 * 864e5).toISOString();
  const trimmed = { ...s, readings: s.readings.filter((r) => r.ts >= cutoff).slice(-20000) };
  await AsyncStorage.setItem(KEY, JSON.stringify(trimmed));
  return trimmed;
}

export async function syncDevice(s: SensorStore, d: DeviceInfo): Promise<SensorStore> {
  const p = PROVIDERS.find((x) => x.id === d.provider);
  if (!p) return s;
  const since = s.lastSync[d.id] ?? new Date(Date.now() - 7 * 864e5).toISOString();
  const fresh = await p.read(d, since);
  const seen = new Set(s.readings.map((r) => `${r.deviceId}|${r.metric}|${r.ts}`));
  const readings = [...s.readings, ...fresh.filter((r) => !seen.has(`${r.deviceId}|${r.metric}|${r.ts}`))];
  return saveSensors({ ...s, readings, lastSync: { ...s.lastSync, [d.id]: new Date().toISOString() } });
}

/** Latest value and 24-hour series per metric, for display. */
export function latest(readings: SensorReading[]) {
  const out: Partial<Record<Metric, { value: number; series: number[] }>> = {};
  const dayAgo = new Date(Date.now() - 864e5).toISOString();
  for (const m of Object.keys(METRIC_UNIT) as Metric[]) {
    const rs = readings.filter((r) => r.metric === m).sort((a, b) => a.ts.localeCompare(b.ts));
    if (!rs.length) continue;
    out[m] = { value: rs[rs.length - 1].value, series: rs.filter((r) => r.ts >= dayAgo).map((r) => r.value).slice(-24) };
  }
  return out;
}
