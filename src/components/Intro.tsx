// The first thing she sees: a bloom unfolds, a moon settles inside, the name writes itself in, petals drift.
import { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, FadeIn, FadeOut, runOnJS, useAnimatedStyle, useSharedValue, withDelay, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, Defs, LinearGradient as SG, Path, Stop } from 'react-native-svg';
import { C, F, GRAD } from '../theme';
import { PetalField } from './ui';

const NAME = 'IRAAVYA'.split('');

function BloomPetal({ angle, delay }: { angle: number; delay: number }) {
  const v = useSharedValue(0);
  useEffect(() => {
    v.value = withDelay(delay, withSpring(1, { damping: 11, stiffness: 70 }));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const st = useAnimatedStyle(() => ({
    opacity: Math.min(1, v.value * 1.2),
    transform: [{ rotate: `${angle * v.value}deg` }, { scale: 0.3 + v.value * 0.7 }],
  }));
  return (
    <Animated.View style={[StyleSheet.absoluteFill, st]}>
      <Svg width={170} height={170} viewBox="0 0 120 120">
        <Defs>
          <SG id={`bp${angle}`} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor="#F6DCD1" />
            <Stop offset="1" stopColor="#B76E79" />
          </SG>
        </Defs>
        <Path d="M60 60 C46 44 46 22 60 12 C74 22 74 44 60 60Z" fill={`url(#bp${angle})`} opacity={0.85} />
      </Svg>
    </Animated.View>
  );
}

function Letter({ ch, i }: { ch: string; i: number }) {
  const v = useSharedValue(0);
  useEffect(() => {
    v.value = withDelay(1300 + i * 110, withTiming(1, { duration: 700, easing: Easing.out(Easing.cubic) }));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const st = useAnimatedStyle(() => ({ opacity: v.value, transform: [{ translateY: (1 - v.value) * 18 }] }));
  return <Animated.Text style={[s.letter, st]}>{ch}</Animated.Text>;
}

export default function Intro({ onDone, tagline }: { onDone: () => void; tagline: string }) {
  const moon = useSharedValue(0);
  const glow = useSharedValue(0);
  const out = useSharedValue(1);
  useEffect(() => {
    moon.value = withDelay(900, withSpring(1, { damping: 9 }));
    glow.value = withSequence(withTiming(1, { duration: 1400 }), withTiming(0.6, { duration: 1400 }));
    out.value = withDelay(3600, withTiming(0, { duration: 650 }, (fin) => fin && runOnJS(onDone)()));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const moonSt = useAnimatedStyle(() => ({ opacity: moon.value, transform: [{ scale: moon.value }, { rotate: `${(1 - moon.value) * -60}deg` }] }));
  const glowSt = useAnimatedStyle(() => ({ opacity: glow.value * 0.8, transform: [{ scale: 0.7 + glow.value * 0.5 }] }));
  const outSt = useAnimatedStyle(() => ({ opacity: out.value }));
  return (
    <Animated.View style={[StyleSheet.absoluteFill, { zIndex: 100 }, outSt]} exiting={FadeOut}>
      <Pressable style={{ flex: 1 }} onPress={onDone} accessibilityLabel="Skip intro">
        <LinearGradient colors={['#FBF5EF', '#F7E5DF', '#EFE3D3']} style={StyleSheet.absoluteFill} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} />
        <PetalField count={12} />
        <View style={s.center}>
          <Animated.View style={[s.glow, glowSt]} />
          <View style={{ width: 170, height: 170 }}>
            {[0, 72, 144, 216, 288].map((a, i) => (
              <BloomPetal key={a} angle={a} delay={150 + i * 120} />
            ))}
            <Animated.View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }, moonSt]}>
              <Svg width={60} height={60} viewBox="0 0 40 40">
                <Defs>
                  <SG id="mg" x1="0" y1="0" x2="0" y2="1">
                    <Stop offset="0" stopColor="#F5E2CF" />
                    <Stop offset="1" stopColor="#C9A27E" />
                  </SG>
                </Defs>
                <Circle cx="20" cy="20" r="17" fill="#FFFDFB" />
                <Path d="M24 9 A11 11 0 1 0 24 31 A13 13 0 0 1 24 9Z" fill="#D4AE8C" />
              </Svg>
            </Animated.View>
          </View>
          <View style={s.nameRow}>
            {NAME.map((ch, i) => (
              <Letter key={i} ch={ch} i={i} />
            ))}
          </View>
          <Animated.Text entering={FadeIn.delay(2300).duration(900)} style={s.tag}>
            {tagline}
          </Animated.Text>
        </View>
      </Pressable>
    </Animated.View>
  );
}

const s = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  glow: { position: 'absolute', width: 300, height: 300, borderRadius: 150, backgroundColor: '#F3CFC6', top: '50%', marginTop: -230 },
  nameRow: { flexDirection: 'row', marginTop: 34 },
  letter: { fontFamily: F.serifMed, fontSize: 40, letterSpacing: 9, color: C.roseDeep },
  tag: { fontFamily: F.serifItalic, fontSize: 16.5, color: C.brown, marginTop: 14, textAlign: 'center', paddingHorizontal: 40, lineHeight: 24 },
});
