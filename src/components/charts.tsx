import { useEffect, useState } from 'react';
import { Text, View, Linking, StyleSheet } from 'react-native';
import Animated, { Easing, useAnimatedProps, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Defs, Line, LinearGradient, Path, Polyline, Rect, Stop, Text as SvgText } from 'react-native-svg';
import type { DayLog } from '../lib/types';
import { addDays, iso, parseISO } from '../lib/dates';
import { C, F } from '../theme';
import { useT, fmtDate } from '../i18n';
import { Card, Muted, P, Press } from './ui';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

/** The big animated cycle ring on Today. */
export function CycleRing({ frac, size = 230, children }: { frac: number; size?: number; children?: React.ReactNode }) {
  const R = size / 2 - 16;
  const Cc = 2 * Math.PI * R;
  const p = useSharedValue(0);
  useEffect(() => {
    p.value = withDelay(250, withTiming(frac <= 0 ? 0 : Math.min(1, Math.max(0.02, frac)), { duration: 1600, easing: Easing.out(Easing.cubic) }));
  }, [frac]); // eslint-disable-line react-hooks/exhaustive-deps
  const props = useAnimatedProps(() => ({ strokeDashoffset: Cc * (1 - p.value) }));
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ position: 'absolute' }}>
        <Defs>
          <LinearGradient id="ring" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor="#F0CBBE" />
            <Stop offset="0.55" stopColor="#D69C9A" />
            <Stop offset="1" stopColor="#B76E79" />
          </LinearGradient>
        </Defs>
        <Circle cx={size / 2} cy={size / 2} r={R + 10} fill="rgba(255,255,255,0.55)" />
        <Circle cx={size / 2} cy={size / 2} r={R} stroke="#F1E3D8" strokeWidth={13} fill="none" />
        {Array.from({ length: 28 }, (_, i) => {
          const a = (i / 28) * Math.PI * 2 - Math.PI / 2;
          return <Circle key={i} cx={size / 2 + Math.cos(a) * (R - 20)} cy={size / 2 + Math.sin(a) * (R - 20)} r={1.4} fill="#E2CFBA" />;
        })}
        <AnimatedCircle cx={size / 2} cy={size / 2} r={R} stroke="url(#ring)" strokeWidth={13} fill="none" strokeLinecap="round" strokeDasharray={`${Cc} ${Cc}`} animatedProps={props} transform={`rotate(-90 ${size / 2} ${size / 2})`} />
      </Svg>
      {children}
    </View>
  );
}

export function PainMoodChart({ logs, days = 60, medStart }: { logs: DayLog[]; days?: number; medStart?: string }) {
  const [W, setW] = useState(320);
  const H = 160;
  const pad = { l: 22, r: 6, t: 12, b: 20 };
  const { lang } = useT();
  const end = iso();
  const start = addDays(end, -(days - 1));
  const by = new Map(logs.map((l) => [l.date, l]));
  const x = (i: number) => pad.l + (i * (W - pad.l - pad.r)) / (days - 1);
  const yP = (p: number) => pad.t + (1 - p / 10) * (H - pad.t - pad.b);
  const yM = (m: number) => pad.t + (1 - (m - 1) / 4) * (H - pad.t - pad.b);
  const pts: string[] = [];
  const shades: number[] = [];
  const moods: { i: number; m: number }[] = [];
  for (let i = 0; i < days; i++) {
    const l = by.get(addDays(start, i));
    if (!l) continue;
    if (l.bleeding === 'period') shades.push(i);
    if (l.pain !== null) pts.push(`${x(i)},${yP(l.pain)}`);
    if (l.mood !== null) moods.push({ i, m: l.mood });
  }
  const medI = medStart && medStart >= start && medStart <= end ? Math.round((parseISO(medStart).getTime() - parseISO(start).getTime()) / 864e5) : null;
  const step = (W - pad.l - pad.r) / (days - 1);
  const reveal = useSharedValue(0);
  useEffect(() => {
    reveal.value = withTiming(1, { duration: 1400, easing: Easing.out(Easing.cubic) });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const mask = useAnimatedStyle(() => ({ width: `${reveal.value * 100}%` }));
  return (
    <View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ marginTop: 6 }}>
      <Animated.View style={[{ overflow: 'hidden' }, mask]}>
        <Svg width={W} height={H}>
          {shades.map((i) => (
            <Rect key={i} x={x(i) - step / 2} y={pad.t} width={step + 0.6} height={H - pad.t - pad.b} fill="#F4DAD6" />
          ))}
          {[0, 5, 10].map((p) => (
            <Line key={p} x1={pad.l} x2={W - pad.r} y1={yP(p)} y2={yP(p)} stroke="#EEDFD3" />
          ))}
          {[0, 5, 10].map((p) => (
            <SvgText key={`t${p}`} x={pad.l - 6} y={yP(p) + 3} fontSize={9} fill={C.muted} textAnchor="end">
              {p}
            </SvgText>
          ))}
          {medI !== null && <Line x1={x(medI)} x2={x(medI)} y1={pad.t} y2={H - pad.b} stroke={C.brown} strokeDasharray="3 3" />}
          <Polyline points={pts.join(' ')} fill="none" stroke={C.rose} strokeWidth={1.9} strokeLinejoin="round" />
          {moods.map(({ i, m }) => (
            <Circle key={i} cx={x(i)} cy={yM(m)} r={2.5} fill={C.gold} />
          ))}
        </Svg>
      </Animated.View>
      <View style={st.axis}>
        <Text style={st.axisT}>{fmtDate(lang.code, start)}</Text>
        <Text style={st.axisT}>{fmtDate(lang.code, end)}</Text>
      </View>
    </View>
  );
}

export function Legend({ med }: { med?: boolean }) {
  const { t } = useT();
  const items: [string, string, boolean?][] = [
    [C.rose, t('lg_pain')],
    [C.gold, t('lg_mood'), true],
    ['#F4DAD6', t('lg_period')],
  ];
  if (med) items.push([C.brown, t('lg_med')]);
  return (
    <View style={st.legend}>
      {items.map(([c, l, dot]) => (
        <View key={l} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <View style={{ width: dot ? 8 : 16, height: dot ? 8 : 6, borderRadius: 4, backgroundColor: c }} />
          <Text style={st.axisT}>{l}</Text>
        </View>
      ))}
    </View>
  );
}

function Bar({ frac, delay }: { frac: number; delay: number }) {
  const w = useSharedValue(0);
  useEffect(() => {
    w.value = withDelay(delay, withTiming(frac, { duration: 900, easing: Easing.out(Easing.cubic) }));
  }, [frac]); // eslint-disable-line react-hooks/exhaustive-deps
  const a = useAnimatedStyle(() => ({ width: `${Math.max(4, w.value * 100)}%` }));
  return (
    <View style={st.track}>
      <Animated.View style={[st.fill, a]} />
    </View>
  );
}
export function Bars({ rows, max, unit = '' }: { rows: { label: string; value: number; note?: string }[]; max: number; unit?: string }) {
  return (
    <View style={{ gap: 12, marginTop: 8 }}>
      {rows.map((r, i) => (
        <View key={r.label + i} style={{ gap: 5 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={st.barLabel} numberOfLines={1}>
              {r.label}
            </Text>
            <Text style={st.barVal}>
              {Number.isInteger(r.value) ? r.value : r.value.toFixed(1)}
              {unit}
              {r.note ? <Text style={st.axisT}> {r.note}</Text> : null}
            </Text>
          </View>
          <Bar frac={r.value / (max || 1)} delay={i * 110} />
        </View>
      ))}
    </View>
  );
}

export function HelpCard({ urgent, delay = 0 }: { urgent?: boolean; delay?: number }) {
  const { t } = useT();
  const call = (n: string) => Linking.openURL(`tel:${n}`).catch(() => {});
  const Row = ({ n, title, sub, red }: { n: string; title: string; sub: string; red?: boolean }) => (
    <Press onPress={() => call(n)} style={st.call} accessibilityLabel={`${title} ${n}`}>
      <View style={[st.callIcon, red && { backgroundColor: C.alertBg }]}>
        <Svg width={18} height={18} viewBox="0 0 24 24">
          <Path d="M6.6 10.8a15.1 15.1 0 006.6 6.6l2.2-2.2a1 1 0 011-.25 11.4 11.4 0 003.6.57 1 1 0 011 1V20a1 1 0 01-1 1A17 17 0 013 4a1 1 0 011-1h3.5a1 1 0 011 1c0 1.25.2 2.45.57 3.57a1 1 0 01-.25 1z" fill={red ? C.alert : C.rose} />
        </Svg>
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[st.callTitle, red && { color: C.alert }]}>{title}</Text>
        <Muted>{sub}</Muted>
      </View>
    </Press>
  );
  return (
    <Card tone={urgent ? 'alert' : 'beige'} title={urgent ? t('help_urgent_title') : t('help_title')} delay={delay}>
      {urgent && <P style={{ marginBottom: 6 }}>{t('help_urgent')}</P>}
      <Row n="14416" title="Tele-MANAS · 14416" sub={t('telemanas_sub')} />
      <Row n="18008914416" title="1-800-891-4416" sub={t('tollfree_sub')} />
      <Row n="112" title={`${t('emergency')} · 112`} sub={t('emergency_sub')} red />
      <Muted style={{ marginTop: 6 }}>{t('doc_note')}</Muted>
    </Card>
  );
}

const st = StyleSheet.create({
  axis: { flexDirection: 'row', justifyContent: 'space-between', paddingLeft: 22 },
  axisT: { fontFamily: F.sans, fontSize: 11.5, color: C.muted },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: 14, marginTop: 8 },
  track: { height: 10, backgroundColor: C.bg2, borderRadius: 6, overflow: 'hidden' },
  fill: { height: 10, borderRadius: 6, backgroundColor: C.pinkDeep },
  barLabel: { fontFamily: F.sansMed, fontSize: 13.5, color: C.ink, flexShrink: 1 },
  barVal: { fontFamily: F.sansBold, fontSize: 13.5, color: C.ink },
  call: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: 'rgba(255,255,255,0.92)', borderRadius: 18, padding: 12, marginVertical: 5, borderWidth: 1, borderColor: C.line },
  callIcon: { width: 38, height: 38, borderRadius: 19, backgroundColor: C.blush, alignItems: 'center', justifyContent: 'center' },
  callTitle: { fontFamily: F.sansBold, fontSize: 16, color: C.roseDeep },
});
