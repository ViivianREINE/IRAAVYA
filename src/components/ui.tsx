import { useEffect, useState, type ReactNode } from 'react';
import { Modal, Platform, Pressable, StyleSheet, Text, TextInput, View, type StyleProp, type TextProps, type TextStyle, type ViewStyle } from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  FadeInDown,
  FadeOut,
  ZoomIn,
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import Svg, { Circle, Path, Rect, ClipPath, Defs } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { C, F, GRAD, R, shadow } from '../theme';
import { Petal } from './Art';
import { useT } from '../i18n';

export const tap = () => {
  if (Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {});
};

/* ---------- text ---------- */
type TP = TextProps & { style?: StyleProp<TextStyle>; children?: ReactNode };
export const H1 = (p: TP) => <Text {...p} style={[s.h1, p.style]} />;
export const H2 = (p: TP) => <Text {...p} style={[s.h2, p.style]} />;
export const H3 = (p: TP) => <Text {...p} style={[s.h3, p.style]} />;
export const P = (p: TP) => <Text {...p} style={[s.p, p.style]} />;
export const Muted = (p: TP) => <Text {...p} style={[s.muted, p.style]} />;
export const Tiny = (p: TP) => <Text {...p} style={[s.tiny, p.style]} />;

/* ---------- page ---------- */
/** Content width cap: phones use the full width; tablets, laptops and the website get a centred column. */
export const MAX_W = 760;
export function Page({ children, petals = true, padTop = true }: { children: ReactNode; petals?: boolean; padTop?: boolean }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <LinearGradient colors={GRAD.page} style={StyleSheet.absoluteFill} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} />
      <View style={[s.glow, { top: -120, right: -100, backgroundColor: '#F3D6CF' }]} />
      <View style={[s.glow, { bottom: -140, left: -120, backgroundColor: '#EFE3D3' }]} />
      {petals && <PetalField count={7} />}
      <View style={{ flex: 1, width: '100%', maxWidth: MAX_W, alignSelf: 'center', paddingTop: padTop ? insets.top : 0 }}>{children}</View>
    </View>
  );
}

export function Scroll({ children, bottom = 120 }: { children: ReactNode; bottom?: number }) {
  return (
    <Animated.ScrollView contentContainerStyle={{ padding: 20, paddingBottom: bottom }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
      {children}
    </Animated.ScrollView>
  );
}

/** Header for pushed screens, with an animated back button. */
export function TopBar({ title, right }: { title?: string; right?: ReactNode }) {
  return (
    <Animated.View entering={FadeIn.duration(400)} style={s.topbar}>
      <Press onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} style={s.backBtn} accessibilityLabel="Back">
        <Svg width={20} height={20} viewBox="0 0 24 24">
          <Path d="M15 5l-7 7 7 7" stroke={C.ink} strokeWidth={2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
      </Press>
      {title ? <Text style={s.topTitle}>{title}</Text> : <View />}
      <View style={{ minWidth: 40, alignItems: 'flex-end' }}>{right}</View>
    </Animated.View>
  );
}

/* ---------- floating petals ---------- */
function FloatingPetal({ i }: { i: number }) {
  const y = useSharedValue(0);
  const r = useSharedValue(0);
  const left = (i * 37 + 11) % 100;
  const dur = 9000 + (i % 4) * 2200;
  useEffect(() => {
    y.value = withDelay(i * 900, withRepeat(withTiming(1, { duration: dur, easing: Easing.linear }), -1, false));
    r.value = withRepeat(withTiming(1, { duration: dur / 2, easing: Easing.inOut(Easing.sin) }), -1, true);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const st = useAnimatedStyle(() => ({
    opacity: y.value < 0.08 ? y.value * 8 * 0.55 : y.value > 0.85 ? (1 - y.value) * 3.6 : 0.55,
    transform: [{ translateY: -40 + y.value * 900 }, { translateX: Math.sin(y.value * 6.28 * 2) * 18 }, { rotate: `${r.value * 140 - 70}deg` }],
  }));
  const colors = [C.pink, C.goldSoft, '#F1D3CE', C.pinkDeep];
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: `${left}%`, top: 0 }, st]}>
      <Petal size={10 + (i % 3) * 5} color={colors[i % colors.length]} />
    </Animated.View>
  );
}
export function PetalField({ count = 8 }: { count?: number }) {
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {Array.from({ length: count }, (_, i) => (
        <FloatingPetal key={i} i={i} />
      ))}
    </View>
  );
}

/* ---------- pressable with spring ---------- */
export function Press({
  children,
  onPress,
  style,
  disabled,
  accessibilityLabel,
  haptic = true,
  role = 'button',
  selected,
}: {
  children: ReactNode;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  disabled?: boolean;
  accessibilityLabel?: string;
  haptic?: boolean;
  role?: 'button' | 'radio' | 'checkbox' | 'tab';
  selected?: boolean;
}) {
  const sc = useSharedValue(1);
  const st = useAnimatedStyle(() => ({ transform: [{ scale: sc.value }] }));
  return (
    <Pressable
      disabled={disabled}
      accessibilityRole={role === 'tab' ? 'tab' : role === 'radio' ? 'radio' : role === 'checkbox' ? 'checkbox' : 'button'}
      accessibilityState={{ disabled, selected, checked: role === 'checkbox' || role === 'radio' ? selected : undefined }}
      accessibilityLabel={accessibilityLabel}
      onPressIn={() => (sc.value = withSpring(0.95, { damping: 15, stiffness: 400 }))}
      onPressOut={() => (sc.value = withSpring(1, { damping: 12, stiffness: 260 }))}
      onPress={() => {
        if (haptic) tap();
        onPress?.();
      }}
    >
      {/* Re-mount on selection change so the highlight always repaints (some Android/Expo Go builds keep the old static style). */}
      <Animated.View key={selected === undefined ? 'n' : selected ? 'on' : 'off'} style={[style, st, disabled && { opacity: 0.45 }]}>
        {children}
      </Animated.View>
    </Pressable>
  );
}

export function Button({ label, onPress, kind = 'primary', disabled, wide, small, icon }: { label: string; onPress?: () => void; kind?: 'primary' | 'ghost' | 'danger' | 'soft'; disabled?: boolean; wide?: boolean; small?: boolean; icon?: ReactNode }) {
  const inner = (
    <View style={[s.btnInner, small && { paddingVertical: 9, paddingHorizontal: 16 }]}>
      {icon}
      <Text style={[s.btnText, kind === 'ghost' && { color: C.ink }, kind === 'soft' && { color: C.roseDeep }, small && { fontSize: 14 }]}>{label}</Text>
    </View>
  );
  return (
    <Press onPress={onPress} disabled={disabled} style={[s.btn, wide && { alignSelf: 'stretch' }, kind === 'primary' && shadow, kind === 'ghost' && s.btnGhost, kind === 'soft' && s.btnSoft, kind === 'danger' && { backgroundColor: C.alert }]} accessibilityLabel={label}>
      {kind === 'primary' ? (
        <LinearGradient colors={GRAD.rose} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ borderRadius: R.pill }}>
          {inner}
        </LinearGradient>
      ) : (
        inner
      )}
    </Press>
  );
}

/* ---------- cards ---------- */
export function Card({ title, sub, children, tone = 'plain', delay = 0, style }: { title?: string; sub?: string; children?: ReactNode; tone?: 'plain' | 'rose' | 'beige' | 'calm' | 'alert'; delay?: number; style?: StyleProp<ViewStyle> }) {
  const colors = tone === 'rose' ? GRAD.roseSoft : tone === 'beige' ? GRAD.beige : tone === 'calm' ? GRAD.calm : tone === 'alert' ? (['#FFFFFF', C.alertBg] as const) : (['#FFFDFB', '#FFF9F5'] as const);
  return (
    <Animated.View entering={FadeInDown.delay(delay).duration(520).springify().damping(18)} style={[s.card, shadow, tone === 'alert' && { borderColor: '#EFC9C5' }, style]}>
      <LinearGradient colors={colors} style={[StyleSheet.absoluteFill, { borderRadius: R.card }]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} />
      {title ? <H3>{title}</H3> : null}
      {sub ? <Muted style={{ marginBottom: 8 }}>{sub}</Muted> : null}
      {children}
    </Animated.View>
  );
}

/* ---------- chips & segment ---------- */
export function Chip({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  const p = useSharedValue(on ? 1 : 0);
  useEffect(() => {
    p.value = withTiming(on ? 1 : 0, { duration: 260 });
  }, [on]); // eslint-disable-line react-hooks/exhaustive-deps
  const st = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(p.value, [0, 1], ['#FFFFFF', C.rose]),
    borderColor: interpolateColor(p.value, [0, 1], [C.line, C.rose]),
  }));
  return (
    <Press onPress={onPress} style={[s.chip]} role="checkbox" selected={on} accessibilityLabel={label}>
      <Animated.View style={[s.chipInner, st]}>
        <Text style={[s.chipText, on && { color: '#fff' }]}>{label}</Text>
      </Animated.View>
    </Press>
  );
}
export function Chips<T extends string>({ options, value, onChange, label }: { options: readonly T[]; value: T[]; onChange: (v: T[]) => void; label: (t: T) => string }) {
  return (
    <View style={s.chips}>
      {options.map((o) => (
        <Chip key={o} label={label(o)} on={value.includes(o)} onPress={() => onChange(value.includes(o) ? value.filter((x) => x !== o) : [...value, o])} />
      ))}
    </View>
  );
}

export function Segment<T extends string>({ options, value, onChange }: { options: { v: T; label: string }[]; value: T | null; onChange: (v: T) => void }) {
  const [w, setW] = useState(0);
  const idx = Math.max(0, options.findIndex((o) => o.v === value));
  const x = useSharedValue(0);
  useEffect(() => {
    x.value = withSpring((idx * (w - 8)) / options.length, { damping: 18, stiffness: 180 });
  }, [idx, w]); // eslint-disable-line react-hooks/exhaustive-deps
  const st = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  return (
    <View style={s.segment} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
      {value !== null && w > 0 && <Animated.View style={[s.segThumb, { width: (w - 8) / options.length }, st]} />}
      {options.map((o) => (
        <Pressable key={o.v} style={s.segBtn} accessibilityRole="radio" accessibilityState={{ selected: value === o.v }} onPress={() => (tap(), onChange(o.v))}>
          <Text style={[s.segText, value === o.v && { color: C.ink, fontFamily: F.sansBold }]}>{o.label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

/* ---------- pain scale ---------- */
const painColor = (i: number) => {
  const stops = ['#F3E3D6', '#F0D2C4', '#E9BCB0', '#E1A79E', '#D6918D', '#C97C7E', '#BC6A72', '#AE5966', '#9E4A5A', '#8C3D4E', '#7A3142'];
  return stops[i];
};
export function PainScale({ value, onChange, label }: { value: number | null; onChange: (n: number) => void; label: string }) {
  const { t } = useT();
  return (
    <View>
      <View style={s.rowBetween}>
        <Text style={s.label}>{label}</Text>
        <Animated.Text key={String(value)} entering={FadeIn.duration(300)} style={[s.painWord]}>
          {value === null ? t('tap_rate') : `${value}/10 · ${t(`pw${value}`)}`}
        </Animated.Text>
      </View>
      <View style={s.painRow}>
        {Array.from({ length: 11 }, (_, i) => {
          const on = value !== null && i <= value;
          return (
            <Press key={i} onPress={() => onChange(i)} style={[s.painDot, on && { backgroundColor: painColor(i), borderColor: painColor(i) }, value === i && { transform: [{ scale: 1.18 }] }]} role="radio" selected={value === i} accessibilityLabel={`${i}: ${t(`pw${i}`)}`}>
              <Text style={[s.painNum, on && { color: i > 3 ? '#fff' : C.ink }]}>{i}</Text>
            </Press>
          );
        })}
      </View>
    </View>
  );
}

/* ---------- mood faces ---------- */
export const MOOD_COLORS = ['#B9B1C6', '#CDB9C2', '#E4CFBE', '#E8B9AE', '#D69596'];
export function MoodFace({ v, size = 46, bounce }: { v: number; size?: number; bounce?: boolean }) {
  const sc = useSharedValue(1);
  useEffect(() => {
    if (bounce) sc.value = withSequence(withSpring(1.25, { damping: 6 }), withSpring(1));
  }, [bounce]); // eslint-disable-line react-hooks/exhaustive-deps
  const st = useAnimatedStyle(() => ({ transform: [{ scale: sc.value }] }));
  const curve = [0, 7, 3.5, 0, -4, -8][v];
  const col = MOOD_COLORS[v - 1];
  return (
    <Animated.View style={st}>
      <Svg width={size} height={size} viewBox="0 0 46 46">
        <Circle cx="23" cy="23" r="21" fill={col} opacity={0.4} />
        <Circle cx="23" cy="23" r="21" fill="none" stroke={col} strokeWidth="1.6" />
        <Circle cx="16" cy="19" r="2.1" fill={C.ink} />
        <Circle cx="30" cy="19" r="2.1" fill={C.ink} />
        {v >= 4 && <Circle cx="12" cy="26" r="3" fill="#E8A8A8" opacity={0.6} />}
        {v >= 4 && <Circle cx="34" cy="26" r="3" fill="#E8A8A8" opacity={0.6} />}
        <Path d={`M15 ${29 + curve / 2} Q23 ${29 - curve} 31 ${29 + curve / 2}`} stroke={C.ink} strokeWidth="2" fill="none" strokeLinecap="round" />
      </Svg>
    </Animated.View>
  );
}
export function MoodPicker({ value, onChange }: { value: number | null; onChange: (n: number) => void }) {
  const { t } = useT();
  return (
    <View style={s.moods}>
      {[1, 2, 3, 4, 5].map((v) => (
        <Press key={v} onPress={() => onChange(v)} style={[s.moodBtn, value === v && s.moodOn]} role="radio" selected={value === v} accessibilityLabel={t(`m${v}`)}>
          <MoodFace v={v} bounce={value === v} />
          <Text style={[s.moodText, value === v && { color: C.ink }]} numberOfLines={1}>
            {t(`m${v}`)}
          </Text>
        </Press>
      ))}
    </View>
  );
}

/* ---------- stepper & PBAC pictures ---------- */
export function Stepper({ value, onChange, label, icon }: { value: number; onChange: (n: number) => void; label: string; icon?: ReactNode }) {
  return (
    <View style={s.stepper}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
        {icon}
        <Text style={s.stepLabel}>{label}</Text>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Press onPress={() => onChange(Math.max(0, value - 1))} disabled={value === 0} style={s.stepBtn} accessibilityLabel={`− ${label}`}>
          <Text style={s.stepSign}>−</Text>
        </Press>
        <Animated.Text key={value} entering={ZoomIn.duration(220)} style={s.stepVal}>
          {value}
        </Animated.Text>
        <Press onPress={() => onChange(value + 1)} style={[s.stepBtn, { backgroundColor: C.blush }]} accessibilityLabel={`+ ${label}`}>
          <Text style={s.stepSign}>+</Text>
        </Press>
      </View>
    </View>
  );
}
export function PadIcon({ level }: { level: 1 | 2 | 3 }) {
  const h = [0, 7, 15, 26][level];
  return (
    <Svg width={24} height={36} viewBox="0 0 26 38">
      <Defs>
        <ClipPath id={`pad${level}`}>
          <Rect x="3" y="2" width="20" height="34" rx="10" />
        </ClipPath>
      </Defs>
      <Rect x="3" y="2" width="20" height="34" rx="10" fill="#fff" stroke="#DCC7B8" />
      <Rect x="3" y={19 - h / 2} width="20" height={h} fill="#B7535F" opacity={0.75} clipPath={`url(#pad${level})`} />
    </Svg>
  );
}
export function TamponIcon({ level }: { level: 1 | 2 | 3 }) {
  const h = [0, 6, 13, 22][level];
  return (
    <Svg width={18} height={36} viewBox="0 0 18 38">
      <Rect x="4" y="4" width="10" height="24" rx="5" fill="#fff" stroke="#DCC7B8" />
      <Rect x="4" y={28 - h} width="10" height={h} rx="4" fill="#B7535F" opacity={0.75} />
      <Path d="M9 28 v8" stroke="#DCC7B8" />
    </Svg>
  );
}
export function Drop({ size = 22 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M12 2 C7 9 5 12.5 5 15.5 A7 7 0 0 0 19 15.5 C19 12.5 17 9 12 2Z" fill="#C97C7E" />
    </Svg>
  );
}

/* ---------- inputs ---------- */
export function Input(props: React.ComponentProps<typeof TextInput>) {
  const [focus, setFocus] = useState(false);
  return <TextInput placeholderTextColor={C.muted} {...props} onFocus={(e) => (setFocus(true), props.onFocus?.(e))} onBlur={(e) => (setFocus(false), props.onBlur?.(e))} style={[s.input, focus && { borderColor: C.pinkDeep, backgroundColor: '#fff' }, props.style]} />;
}

export function Toggle({ value, onChange, label, sub }: { value: boolean; onChange: (v: boolean) => void; label: string; sub?: string }) {
  const x = useSharedValue(value ? 1 : 0);
  useEffect(() => {
    x.value = withSpring(value ? 1 : 0, { damping: 16 });
  }, [value]); // eslint-disable-line react-hooks/exhaustive-deps
  const knob = useAnimatedStyle(() => ({ transform: [{ translateX: x.value * 20 }] }));
  const track = useAnimatedStyle(() => ({ backgroundColor: interpolateColor(x.value, [0, 1], [C.beige, C.rose]) }));
  return (
    <Press onPress={() => onChange(!value)} style={s.toggleRow} role="checkbox" selected={value} accessibilityLabel={label}>
      <View style={{ flex: 1, paddingRight: 12 }}>
        <Text style={s.p}>{label}</Text>
        {sub ? <Muted>{sub}</Muted> : null}
      </View>
      <Animated.View style={[s.track, track]}>
        <Animated.View style={[s.knob, knob]} />
      </Animated.View>
    </Press>
  );
}

/* ---------- dialog ---------- */
export function useConfirm() {
  const [st, setSt] = useState<{ text: string; yes: string; run: () => void } | null>(null);
  const { t } = useT();
  const node = (
    <Modal transparent visible={!!st} animationType="fade" onRequestClose={() => setSt(null)}>
      <Pressable style={s.backdrop} onPress={() => setSt(null)}>
        <Animated.View entering={ZoomIn.springify().damping(16)} exiting={FadeOut} style={s.dialog}>
          <P>{st?.text}</P>
          <View style={[s.row, { justifyContent: 'flex-end', marginTop: 14 }]}>
            <Button kind="ghost" small label={t('cancel')} onPress={() => setSt(null)} />
            <Button
              kind="danger"
              small
              label={st?.yes ?? ''}
              onPress={() => {
                st?.run();
                setSt(null);
              }}
            />
          </View>
        </Animated.View>
      </Pressable>
    </Modal>
  );
  return { ask: (text: string, yes: string, run: () => void) => setSt({ text, yes, run }), node };
}

/** Gentle pulsing ring, used behind the mic and breathing orb. */
export function Pulse({ size, color, active = true, delay = 0 }: { size: number; color: string; active?: boolean; delay?: number }) {
  const v = useSharedValue(0);
  useEffect(() => {
    v.value = active ? withDelay(delay, withRepeat(withTiming(1, { duration: 2200, easing: Easing.out(Easing.quad) }), -1, false)) : withTiming(0);
  }, [active]); // eslint-disable-line react-hooks/exhaustive-deps
  const st = useAnimatedStyle(() => ({ opacity: (1 - v.value) * 0.55, transform: [{ scale: 0.8 + v.value * 0.7 }] }));
  return <Animated.View pointerEvents="none" style={[{ position: 'absolute', width: size, height: size, borderRadius: size / 2, backgroundColor: color }, st]} />;
}

export const s = StyleSheet.create({
  h1: { fontFamily: F.serifMed, fontSize: 31, lineHeight: 38, color: C.ink, letterSpacing: -0.3 },
  h2: { fontFamily: F.serifMed, fontSize: 23, lineHeight: 30, color: C.ink },
  h3: { fontFamily: F.serifMed, fontSize: 19, lineHeight: 25, color: C.ink, marginBottom: 2 },
  p: { fontFamily: F.sans, fontSize: 15.5, lineHeight: 23, color: C.ink },
  muted: { fontFamily: F.sans, fontSize: 14, lineHeight: 20, color: C.muted },
  tiny: { fontFamily: F.sans, fontSize: 11.5, lineHeight: 16, color: C.muted, marginTop: 8 },
  label: { fontFamily: F.sansBold, fontSize: 13.5, color: C.brown, marginTop: 14, marginBottom: 8 },
  glow: { position: 'absolute', width: 320, height: 320, borderRadius: 160, opacity: 0.55 },
  topbar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 8 },
  backBtn: { width: 42, height: 42, borderRadius: 21, backgroundColor: 'rgba(255,255,255,0.85)', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: C.line },
  topTitle: { fontFamily: F.serifMed, fontSize: 18, color: C.ink },
  btn: { borderRadius: R.pill, alignSelf: 'flex-start' },
  btnInner: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 15, paddingHorizontal: 24 },
  btnText: { fontFamily: F.sansBold, fontSize: 15.5, color: '#fff' },
  btnGhost: { backgroundColor: 'rgba(255,255,255,0.9)', borderWidth: 1, borderColor: C.line },
  btnSoft: { backgroundColor: C.blush },
  card: { borderRadius: R.card, padding: 18, marginVertical: 8, borderWidth: 1, borderColor: C.line, overflow: 'hidden', backgroundColor: C.paper },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { borderRadius: R.pill },
  chipInner: { borderRadius: R.pill, borderWidth: 1, paddingVertical: 9, paddingHorizontal: 15 },
  chipText: { fontFamily: F.sansMed, fontSize: 14, color: C.ink },
  segment: { flexDirection: 'row', backgroundColor: C.bg2, borderRadius: R.pill, padding: 4 },
  segThumb: { position: 'absolute', top: 4, bottom: 4, left: 4, backgroundColor: '#fff', borderRadius: R.pill, ...shadow, shadowOpacity: 0.08 },
  segBtn: { flex: 1, paddingVertical: 10, alignItems: 'center' },
  segText: { fontFamily: F.sansMed, fontSize: 14, color: C.muted },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  painWord: { fontFamily: F.sansBold, fontSize: 13.5, color: C.rose, flexShrink: 1, textAlign: 'right', marginTop: 6 },
  painRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 },
  painDot: { width: 27, height: 27, borderRadius: 14, borderWidth: 1, borderColor: C.line, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  painNum: { fontFamily: F.sansMed, fontSize: 11.5, color: C.muted },
  moods: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 },
  moodBtn: { alignItems: 'center', paddingVertical: 8, paddingHorizontal: 2, borderRadius: 18, width: 62, borderWidth: 1, borderColor: 'transparent' },
  moodOn: { backgroundColor: '#fff', borderColor: C.line, ...shadow, shadowOpacity: 0.12 },
  moodText: { fontFamily: F.sans, fontSize: 11, color: C.muted, marginTop: 4 },
  stepper: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: C.line, gap: 8 },
  stepLabel: { fontFamily: F.sans, fontSize: 14, color: C.ink, flexShrink: 1 },
  stepBtn: { width: 36, height: 36, borderRadius: 18, borderWidth: 1, borderColor: C.line, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  stepSign: { fontSize: 19, color: C.ink, lineHeight: 22 },
  stepVal: { fontFamily: F.sansBold, fontSize: 16, minWidth: 22, textAlign: 'center', color: C.ink },
  input: { borderWidth: 1, borderColor: C.line, backgroundColor: 'rgba(255,255,255,0.85)', borderRadius: R.input, paddingVertical: 13, paddingHorizontal: 15, fontFamily: F.sans, fontSize: 15.5, color: C.ink },
  toggleRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12 },
  track: { width: 50, height: 30, borderRadius: 15, padding: 3 },
  knob: { width: 24, height: 24, borderRadius: 12, backgroundColor: '#fff', ...shadow, shadowOpacity: 0.15 },
  backdrop: { flex: 1, backgroundColor: 'rgba(74,53,48,0.35)', alignItems: 'center', justifyContent: 'center', padding: 24 },
  dialog: { backgroundColor: C.paper, borderRadius: 26, padding: 22, width: '100%', maxWidth: 380, ...shadow },
});
