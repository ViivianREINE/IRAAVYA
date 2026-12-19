# Wearables and sensors: integration guide

IRAAVYA is ready for smartwatches, smart rings and the IRAAVYA belly patch (EndoSense). Every device connects through one interface and produces the same records, so adding a device means writing one provider file.

## Where things are

| File | Purpose |
|---|---|
| `src/lib/sensors.ts` | Data types, the `SensorProvider` interface, provider registry, local storage (30 days), the `latest()` summary and `DemoProvider` |
| `src/app/devices.tsx` | Devices screen (More → Devices): connect or remove a device, latest readings and 24-hour sparklines |
| `server/api/ingest.js` | `POST /api/ingest` for remote upload (cloud sync, clinic dashboards, devices with Wi-Fi) |

## Data contract

```ts
type Metric = 'skinTemp' | 'heartRate' | 'hrv' | 'sleep' | 'steps' | 'spo2' | 'pelvic';
interface SensorReading { ts: string /* ISO 8601 */; metric: Metric; value: number; deviceId: string; source: 'demo'|'ble'|'healthconnect'|'healthkit'|'cloud' }
```

Units:

| Metric | Unit |
|---|---|
| skinTemp | °C |
| heartRate | bpm |
| hrv | ms (RMSSD) |
| sleep | hours |
| steps | steps |
| spo2 | % |
| pelvic | 0–100 index (belly patch EMG or cramp intensity) |

## Adding a real device

1. Write a provider that implements `SensorProvider` (`available`, `connect`, `disconnect`, `read`).
2. Add it to `PROVIDERS` in `src/lib/sensors.ts`. The Devices screen lists it automatically.

| Device type | Library | Notes |
|---|---|---|
| Android smartwatches and rings (Samsung, Fitbit, Oura, Noise, boAt via Health Connect) | `react-native-health-connect` + its Expo config plugin | Needs a dev or store build, not Expo Go. Request only the read permissions used. |
| Apple Watch and rings on iPhone | `@kingstinct/react-native-healthkit` | Add the HealthKit entitlement and usage strings in `app.json`. |
| IRAAVYA belly patch (BLE) | `react-native-ble-plx` | Suggested GATT layout: service `0000ira0-…`; characteristic for pelvic index (uint8, notify); characteristic for skin temperature (int16 centi-°C, notify); battery service `0x180F`. |

## Remote upload

```
POST https://<your-server>.vercel.app/api/ingest
Authorization: Bearer <INGEST_TOKEN>
Content-Type: application/json

{ "deviceId": "patch-01", "kind": "patch", "readings": [ { "ts": "2026-12-19T10:00:00Z", "metric": "pelvic", "value": 42 } ] }
```

- Returns `202` with `{ accepted, rejected, stored: false }`.
- To turn on remote access, connect storage (for example Supabase Postgres with row-level security per user) and add sign-in. Keep the phone-first default: data leaves the phone only with explicit consent.

## How readings will feed the app

- **Skin temperature:** a sustained rise of about 0.3 °C confirms the luteal phase, which improves cycle predictions. Ignore it in treatment mode.
- **Resting heart rate and HRV:** pain and stress markers. The insights can compare them with logged pain and relief.
- **Pelvic index (patch):** objective cramp intensity beside the 0–10 pain score in the doctor report.
