// Connected devices: smartwatch, smart ring and the IRAAVYA belly patch (EndoSense).
// Real device providers plug into src/lib/sensors.ts; until then a demo device shows the full flow.
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { useT } from '../i18n';
import { C, F } from '../theme';
import { Button, Card, Muted, P, Page, Press, Scroll, Tiny, TopBar } from '../components/ui';
import { DemoProvider, METRIC_UNIT, latest, loadSensors, saveSensors, syncDevice, type DeviceInfo, type DeviceKind, type Metric } from '../lib/sensors';

const KINDS: { k: DeviceKind; icon: string }[] = [
  { k: 'watch', icon: 'M8 3h8l1 4H7zM8 21h8l1-4H7zM6 7h12v10H6z' },
  { k: 'ring', icon: 'M12 5a7 7 0 100 14 7 7 0 000-14zm0 3a4 4 0 110 8 4 4 0 010-8z' },
  { k: 'patch', icon: 'M4 9a5 5 0 015-5h6a5 5 0 015 5v6a5 5 0 01-5 5H9a5 5 0 01-5-5zM9 12h6M12 9v6' },
];

function Spark({ data }: { data: number[] }) {
  if (data.length < 2) return null;
  const w = 120;
  const h = 32;
  const lo = Math.min(...data);
  const hi = Math.max(...data);
  const pts = data.map((v, i) => `${(i / (data.length - 1)) * w},${h - ((v - lo) / (hi - lo || 1)) * (h - 4) - 2}`).join(' ');
  return (
    <Svg width={w} height={h}>
      <Path d={`M${pts.replace(/ /g, ' L')}`} stroke={C.rose} strokeWidth={1.8} fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

export default function Devices() {
  const { t } = useT();
  const [devices, setDevices] = useState<DeviceInfo[]>([]);
  const [vals, setVals] = useState<ReturnType<typeof latest>>({});
  const [busy, setBusy] = useState(false);

  const refresh = async () => {
    let s = await loadSensors();
    for (const d of s.devices) s = await syncDevice(s, d);
    setDevices(s.devices);
    setVals(latest(s.readings));
  };
  useEffect(() => {
    void refresh();
  }, []);

  const connectDemo = async (k: DeviceKind) => {
    setBusy(true);
    const s = await loadSensors();
    const d = await DemoProvider.connect(k);
    const next = await saveSensors({ ...s, devices: [...s.devices.filter((x) => x.id !== d.id), d] });
    const synced = await syncDevice(next, d);
    setDevices(synced.devices);
    setVals(latest(synced.readings));
    setBusy(false);
  };
  const disconnect = async (id: string) => {
    const s = await loadSensors();
    const next = await saveSensors({ ...s, devices: s.devices.filter((x) => x.id !== id), readings: s.readings.filter((r) => r.deviceId !== id) });
    setDevices(next.devices);
    setVals(latest(next.readings));
  };

  return (
    <Page>
      <TopBar title={t('dev_title')} />
      <Scroll>
        <P style={{ marginBottom: 6 }}>{t('dev_intro')}</P>
        {KINDS.map(({ k, icon }, i) => {
          const d = devices.find((x) => x.kind === k);
          return (
            <Card key={k} delay={i * 80}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <View style={st.icon}>
                  <Svg width={22} height={22} viewBox="0 0 24 24">
                    <Path d={icon} stroke={C.rose} strokeWidth={1.6} fill="none" strokeLinejoin="round" />
                  </Svg>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={st.name}>{t(`dev_${k}`)}</Text>
                  <Muted style={{ fontSize: 12.5 }}>{d ? `${t('dev_live')} · ${d.name}` : t('dev_soon')}</Muted>
                </View>
                {d ? (
                  <View style={st.dot}>
                    <Svg width={10} height={10}>
                      <Circle cx={5} cy={5} r={5} fill={C.sage} />
                    </Svg>
                  </View>
                ) : null}
              </View>
              <View style={{ flexDirection: 'row', gap: 8, marginTop: 12, flexWrap: 'wrap' }}>
                {d ? <Button small kind="ghost" label={t('remove')} onPress={() => disconnect(d.id)} /> : <Button small kind="soft" label={t('dev_demo')} disabled={busy} onPress={() => connectDemo(k)} />}
              </View>
            </Card>
          );
        })}

        {Object.keys(vals).length > 0 && (
          <Card title={t('dev_readings')} delay={260}>
            {(Object.keys(vals) as Metric[]).map((m, i) => (
              <Animated.View key={m} entering={FadeInDown.delay(i * 50)} style={st.metric}>
                <View style={{ flex: 1 }}>
                  <Muted style={{ fontSize: 12.5 }}>{t(`dev_m_${m}`)}</Muted>
                  <Text style={st.val}>
                    {vals[m]!.value} <Text style={st.unit}>{METRIC_UNIT[m]}</Text>
                  </Text>
                </View>
                <Spark data={vals[m]!.series} />
              </Animated.View>
            ))}
            <Press onPress={refresh} style={{ paddingTop: 10 }}>
              <Text style={st.link}>↻ {t('dev_sync')}</Text>
            </Press>
          </Card>
        )}

        <Card tone="beige" delay={320}>
          <P>{t('dev_demo_sub')}</P>
          <Tiny style={{ marginTop: 8 }}>{t('dev_private')}</Tiny>
        </Card>
        <View style={{ alignItems: 'center', marginTop: 6 }}>
          <Svg width={90} height={8}>
            <Rect x={0} y={3} width={90} height={2} rx={1} fill={C.line} />
          </Svg>
        </View>
      </Scroll>
    </Page>
  );
}

const st = StyleSheet.create({
  icon: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: C.blush },
  name: { fontFamily: F.sansBold, fontSize: 16, color: C.ink },
  dot: { padding: 4 },
  metric: { flexDirection: 'row', alignItems: 'center', paddingVertical: 9, borderBottomWidth: 1, borderBottomColor: C.line },
  val: { fontFamily: F.serifMed, fontSize: 22, color: C.ink },
  unit: { fontFamily: F.sans, fontSize: 13, color: C.muted },
  link: { fontFamily: F.sansBold, fontSize: 14, color: C.roseDeep },
});
