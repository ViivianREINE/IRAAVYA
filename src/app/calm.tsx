import { useEffect, useRef, useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, FadeInDown, cancelAnimation, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { useT } from '../i18n';
import { C, F } from '../theme';
import { Button, Card, Muted, Page, Pulse, Scroll, Segment, TopBar } from '../components/ui';

const PATTERNS = {
  slow: [['inhale', 4], ['hold', 2], ['exhale', 6]] as [string, number][],
  box: [['inhale', 4], ['hold', 4], ['exhale', 4], ['hold', 4]] as [string, number][],
};

export default function Calm() {
  const { t } = useT();
  const [mode, setMode] = useState<'slow' | 'box'>('slow');
  const [running, setRunning] = useState(false);
  const [idx, setIdx] = useState(0);
  const [left, setLeft] = useState(0);
  const [rounds, setRounds] = useState(0);
  const scale = useSharedValue(0.62);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const steps = PATTERNS[mode];

  useEffect(() => {
    if (!running) {
      cancelAnimation(scale);
      scale.value = withTiming(0.62, { duration: 600 });
      return;
    }
    const [label, secs] = steps[idx];
    if (label === 'inhale') scale.value = withTiming(1, { duration: secs * 1000, easing: Easing.inOut(Easing.sin) });
    if (label === 'exhale') scale.value = withTiming(0.55, { duration: secs * 1000, easing: Easing.inOut(Easing.sin) });
    if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Soft).catch(() => {});
    setLeft(secs);
    timer.current = setInterval(() => setLeft((l) => l - 1), 1000);
    const next = setTimeout(() => {
      const n = (idx + 1) % steps.length;
      if (n === 0) setRounds((r) => r + 1);
      setIdx(n);
    }, secs * 1000);
    return () => {
      clearTimeout(next);
      if (timer.current) clearInterval(timer.current);
    };
  }, [running, idx, mode]); // eslint-disable-line react-hooks/exhaustive-deps

  const orb = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const label = steps[idx][0];

  return (
    <Page>
      <TopBar title={t('calm_title')} />
      <Scroll>
        <Muted>{t('calm_sub')}</Muted>
        <View style={{ marginTop: 14 }}>
          <Segment
            value={mode}
            onChange={(m) => {
              setMode(m);
              setIdx(0);
              setRunning(false);
            }}
            options={[
              { v: 'slow', label: t('slow') },
              { v: 'box', label: t('box') },
            ]}
          />
        </View>
        <View style={st.stage}>
          <Pulse size={250} color="#F3D6CF" active={running} />
          <Pulse size={250} color="#EFE3D3" active={running} delay={1100} />
          <Animated.View style={[st.orb, orb]}>
            <LinearGradient colors={['#FFFFFF', '#F4D7D0', '#E2C6B2']} start={{ x: 0.2, y: 0.1 }} end={{ x: 0.9, y: 1 }} style={StyleSheet.absoluteFill} />
          </Animated.View>
          <View style={{ alignItems: 'center' }}>
            <Text style={st.big}>{running ? t(label) : t('ready')}</Text>
            <Text style={st.count}>{running ? left > 0 ? left : '' : steps.map((s) => s[1]).join(' · ')}</Text>
          </View>
        </View>
        <Button wide label={running ? `${t('stop')} · ${t('rounds', { n: rounds })}` : t('start')} onPress={() => (setIdx(0), setRounds(0), setRunning(!running))} />
        <Card title={t('ground_title')} sub={t('ground_sub')} tone="beige" delay={150}>
          {(['g5', 'g4', 'g3', 'g2', 'g1'] as const).map((k, i) => (
            <Animated.View key={k} entering={FadeInDown.delay(250 + i * 90)} style={st.ground}>
              <View style={st.gNum}>
                <Text style={st.gNumT}>{5 - i}</Text>
              </View>
              <Text style={st.gT}>{t(k)}</Text>
            </Animated.View>
          ))}
        </Card>
        <Card title={t('kind_title')} tone="rose" delay={300}>
          <Text style={st.quote}>“{t('kind_quote')}”</Text>
        </Card>
      </Scroll>
    </Page>
  );
}

const st = StyleSheet.create({
  stage: { height: 320, alignItems: 'center', justifyContent: 'center', marginVertical: 10 },
  orb: { position: 'absolute', width: 250, height: 250, borderRadius: 125, overflow: 'hidden', shadowColor: '#B76E79', shadowOpacity: 0.25, shadowRadius: 30, elevation: 6 },
  big: { fontFamily: F.serifMed, fontSize: 28, color: C.ink },
  count: { fontFamily: F.sans, fontSize: 20, color: C.brown, minHeight: 28, marginTop: 4 },
  ground: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 6 },
  gNum: { width: 30, height: 30, borderRadius: 15, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: C.line },
  gNumT: { fontFamily: F.serifMed, color: C.rose, fontSize: 15 },
  gT: { fontFamily: F.sans, fontSize: 15, color: C.ink, flex: 1 },
  quote: { fontFamily: F.serifItalic, fontSize: 19, lineHeight: 28, color: C.roseDeep },
});
