import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Redirect, Tabs } from 'expo-router';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withRepeat, withTiming, Easing } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import Svg, { Path, Circle } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../../state';
import { useT } from '../../i18n';
import { C, F, GRAD, shadow } from '../../theme';
import { Press } from '../../components/ui';

const ICONS: Record<string, string> = {
  index: 'M4 11l8-7 8 7v9h-5v-6h-6v6H4z',
  log: 'M6 4h10l3 3v13H6zM9 10h7M9 14h7M9 18h4',
  mind: 'M12 20s-7-4.5-7-10a4 4 0 017-2.6A4 4 0 0119 10c0 5.5-7 10-7 10z',
  insights: 'M5 20V11M11 20V5M17 20v-7M3 20h18',
};

function TabIcon({ name, focused }: { name: string; focused: boolean }) {
  const v = useSharedValue(focused ? 1 : 0);
  useEffect(() => {
    v.value = withSpring(focused ? 1 : 0, { damping: 13 });
  }, [focused]); // eslint-disable-line react-hooks/exhaustive-deps
  const st = useAnimatedStyle(() => ({ transform: [{ translateY: -v.value * 3 }, { scale: 1 + v.value * 0.12 }] }));
  const dot = useAnimatedStyle(() => ({ opacity: v.value, transform: [{ scale: v.value }] }));
  return (
    <View style={{ alignItems: 'center' }}>
      <Animated.View style={st}>
        <Svg width={24} height={24} viewBox="0 0 24 24">
          <Path d={ICONS[name]} fill={focused && name === 'mind' ? '#F1D3CE' : 'none'} stroke={focused ? C.rose : C.muted} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
      </Animated.View>
      <Animated.View style={[s.dot, dot]} />
    </View>
  );
}

function IraaOrb({ focused }: { focused: boolean }) {
  const g = useSharedValue(0);
  useEffect(() => {
    g.value = withRepeat(withTiming(1, { duration: 2600, easing: Easing.inOut(Easing.sin) }), -1, true);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const halo = useAnimatedStyle(() => ({ opacity: 0.25 + g.value * 0.35, transform: [{ scale: 1 + g.value * 0.18 }] }));
  return (
    <View style={s.orbWrap}>
      <Animated.View style={[s.orbHalo, halo]} />
      <LinearGradient colors={GRAD.rose} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[s.orb, shadow, focused && { borderWidth: 3, borderColor: '#fff' }]}>
        <Svg width={28} height={28} viewBox="0 0 24 24">
          <Path d="M4 12c0-4.4 3.6-8 8-8s8 3.6 8 8-3.6 8-8 8c-1.4 0-2.7-.3-3.8-1L4 20l1-3.8C4.4 15 4 13.5 4 12z" fill="#FFF7F3" />
          <Circle cx="8.8" cy="12" r="1.2" fill={C.rose} />
          <Circle cx="12" cy="12" r="1.2" fill={C.rose} />
          <Circle cx="15.2" cy="12" r="1.2" fill={C.rose} />
        </Svg>
      </LinearGradient>
    </View>
  );
}

type BarProps = Parameters<NonNullable<React.ComponentProps<typeof Tabs>['tabBar']>>[0];

function TabBar({ state, emitter, navigateToTab }: BarProps) {
  const insets = useSafeAreaInsets();
  const { t } = useT();
  const labels: Record<string, string> = { index: t('tab_today'), log: t('tab_log'), iraa: t('tab_iraa'), mind: t('tab_mind'), insights: t('tab_insights') };
  return (
    <View style={[s.barOuter, { paddingBottom: Math.max(insets.bottom, 10) }]}>
      <BlurView intensity={40} tint="light" style={StyleSheet.absoluteFill} />
      <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(251,245,239,0.86)' }]} />
      <View style={s.bar}>
        {state.routes.map((r, i) => {
          const focused = state.index === i;
          const go = () => {
            const e = emitter.emit({ type: 'tabPress', target: r.key, canPreventDefault: true });
            if (!focused && !e.defaultPrevented) navigateToTab(r.key);
          };
          if (r.name === 'iraa')
            return (
              <Press key={r.key} onPress={go} style={s.item} role="tab" selected={focused} accessibilityLabel={labels[r.name]}>
                <IraaOrb focused={focused} />
                <Text style={[s.label, { marginTop: 2 }, focused && s.labelOn]}>{labels[r.name]}</Text>
              </Press>
            );
          return (
            <Press key={r.key} onPress={go} style={s.item} role="tab" selected={focused} accessibilityLabel={labels[r.name]}>
              <TabIcon name={r.name} focused={focused} />
              <Text style={[s.label, focused && s.labelOn]} numberOfLines={1}>
                {labels[r.name]}
              </Text>
            </Press>
          );
        })}
      </View>
    </View>
  );
}

export default function TabsLayout() {
  const { store } = useApp();
  if (!store.profile.onboardedAt) return <Redirect href="/onboarding" />;
  return (
    <Tabs tabBar={(p) => <TabBar {...p} />} screenOptions={{ headerShown: false, animation: 'shift', sceneStyle: { backgroundColor: C.bg } }}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="log" />
      <Tabs.Screen name="iraa" />
      <Tabs.Screen name="mind" />
      <Tabs.Screen name="insights" />
    </Tabs>
  );
}

const s = StyleSheet.create({
  barOuter: { position: 'absolute', left: 0, right: 0, bottom: 0, borderTopWidth: 1, borderTopColor: C.line, overflow: 'hidden', borderTopLeftRadius: 28, borderTopRightRadius: 28 },
  bar: { flexDirection: 'row', justifyContent: 'space-around', alignItems: 'flex-end', paddingTop: 8, width: '100%', maxWidth: 760, alignSelf: 'center' },
  item: { alignItems: 'center', minWidth: 60, paddingHorizontal: 4 },
  label: { fontFamily: F.sansMed, fontSize: 11, color: C.muted, marginTop: 1 },
  labelOn: { color: C.rose, fontFamily: F.sansBold },
  dot: { width: 4, height: 4, borderRadius: 2, backgroundColor: C.rose, marginTop: 2 },
  orbWrap: { width: 62, height: 62, alignItems: 'center', justifyContent: 'center', marginTop: -26 },
  orbHalo: { position: 'absolute', width: 64, height: 64, borderRadius: 32, backgroundColor: C.pink },
  orb: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
});
