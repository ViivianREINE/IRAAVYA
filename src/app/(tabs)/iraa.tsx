// Iraa: a real-time voice AI agent (Vapi) first, with typed chat as the alternative.
import { useEffect, useRef, useState } from 'react';
import { Linking, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import Animated, { FadeIn, FadeInDown, FadeInUp, LinearTransition, useAnimatedStyle, useSharedValue, withRepeat, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path, Rect } from 'react-native-svg';
import { useApp } from '../../state';
import { useT } from '../../i18n';
import { isCrisis, summarise } from '../../lib/companion';
import { treatmentLabel } from '../../lib/cycle';
import { C, F, GRAD, shadow } from '../../theme';
import { Button, H2, Muted, P, Page, Press, Pulse, Segment, Tiny } from '../../components/ui';
import { LogoMark } from '../../components/Art';
import { MicIcon } from '../../components/icons';
import { IraaChat } from '../../components/IraaChat';
import { VoiceAgent } from '../../voice/VoiceAgent';
import { applyTool } from '../../voice/tools';
import { lookupMedicine } from '../../lib/medlookup';
import { effectsOf } from '../../lib/meds';
import { remindRelief } from '../../lib/notify';
import { addDays, iso } from '../../lib/dates';
import { VAPI_ASSISTANT_ID, VAPI_PUBLIC_KEY, callOverrides, voiceConfigured } from '../../voice/config';
import type { VoiceEvent, VoiceHandle, VoiceStatus } from '../../voice/types';

type Line = { role: 'user' | 'assistant'; text: string; final: boolean };

export default function Iraa() {
  const { t } = useT();
  const [mode, setMode] = useState<'voice' | 'text'>('voice');
  return (
    <Page petals={false}>
      <Animated.View entering={FadeInDown.duration(600)} style={st.head}>
        <View style={{ flex: 1 }}>
          <H2>{t('iraa_title')}</H2>
          <Muted>{mode === 'voice' ? t('v_tag') : t('iraa_sub')}</Muted>
        </View>
      </Animated.View>
      <View style={{ paddingHorizontal: 18, paddingBottom: 4 }}>
        <Segment options={[{ v: 'voice' as const, label: t('v_mode_voice') }, { v: 'text' as const, label: t('v_mode_text') }]} value={mode} onChange={setMode} />
      </View>
      {mode === 'voice' ? <VoiceCall onType={() => setMode('text')} /> : <IraaChat />}
    </Page>
  );
}

function Orb({ level, live, speaking }: { level: number; live: boolean; speaking: boolean }) {
  const sc = useSharedValue(1);
  const breathe = useSharedValue(0);
  useEffect(() => {
    breathe.value = withRepeat(withSequence(withTiming(1, { duration: 2600 }), withTiming(0, { duration: 2600 })), -1, false);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    sc.value = withSpring(1 + Math.min(level, 1) * 0.22, { damping: 14, stiffness: 180 });
  }, [level]); // eslint-disable-line react-hooks/exhaustive-deps
  const a = useAnimatedStyle(() => ({ transform: [{ scale: sc.value * (1 + breathe.value * 0.03) }] }));
  const halo = useAnimatedStyle(() => ({ opacity: 0.35 + breathe.value * 0.35, transform: [{ scale: 1.08 + breathe.value * 0.08 }] }));
  return (
    <View style={st.orbWrap}>
      <Animated.View style={[st.halo, halo]} />
      {live && <Pulse size={250} color={speaking ? C.pinkDeep : C.pink} active />}
      <Animated.View style={[st.orb, shadow, a]}>
        <LinearGradient colors={speaking ? GRAD.rose : (['#FFF9F6', '#F3D9D3'] as const)} start={{ x: 0.1, y: 0 }} end={{ x: 0.9, y: 1 }} style={st.orbFill}>
          <LogoMark size={96} />
        </LinearGradient>
      </Animated.View>
    </View>
  );
}

function VoiceCall({ onType }: { onType: () => void }) {
  const { t, lang } = useT();
  const { store, settings, update } = useApp();
  const storeRef = useRef(store);
  storeRef.current = store;
  const [saved, setSaved] = useState<string[]>([]);
  const agent = useRef<VoiceHandle>(null);
  const [status, setStatus] = useState<VoiceStatus>('idle');
  const [speaking, setSpeaking] = useState(false);
  const [muted, setMuted] = useState(false);
  const [level, setLevel] = useState(0);
  const [lines, setLines] = useState<Line[]>([]);
  const [crisis, setCrisis] = useState(false);
  const [err, setErr] = useState('');
  const ready = voiceConfigured();

  useEffect(() => () => agent.current?.stop(), []);

  const onEvent = (e: VoiceEvent) => {
    switch (e.type) {
      case 'status':
        setStatus(e.status);
        if (e.status === 'ended') {
          setSpeaking(false);
          setLevel(0);
          setMuted(false);
        }
        if (e.status === 'live') setErr('');
        break;
      case 'speaking':
        setSpeaking(e.on);
        if (!e.on) setLevel(0);
        break;
      case 'volume':
        setLevel(e.v);
        break;
      case 'muted':
        setMuted(e.on);
        break;
      case 'transcript':
        if (e.role === 'user' && e.final && isCrisis(e.text)) setCrisis(true);
        setLines((cur) => {
          const last = cur[cur.length - 1];
          const next = last && !last.final && last.role === e.role ? [...cur.slice(0, -1), { role: e.role, text: e.text, final: e.final }] : [...cur, { role: e.role, text: e.text, final: e.final }];
          return next.slice(-6);
        });
        break;
      case 'error':
        setErr(e.message);
        setStatus((cur) => (cur === 'connecting' ? 'idle' : cur));
        break;
      case 'tool':
        void runTool(e.name, e.args);
        break;
    }
  };

  // The voice agent asked the app to do something (log, add a medicine, change treatment mode…).
  const runTool = async (name: string, args: Record<string, unknown>) => {
    if (name === 'add_medicine') {
      const nm = String(args.name ?? '').trim();
      if (!nm) return;
      const ago = Number(args.started_days_ago);
      const r = await lookupMedicine(nm, lang.english, addDays(iso(), -(Number.isFinite(ago) ? Math.max(0, Math.round(ago)) : 0)));
      const cur = storeRef.current;
      const meds = [...cur.profile.meds.filter((x) => !(r.med.libId && x.libId === r.med.libId)), r.med];
      update({ ...cur, profile: { ...cur.profile, meds } });
      const fx = effectsOf(r.med);
      setSaved((x) => [...x, r.med.name].slice(-4));
      agent.current?.note(
        `Added medicine "${r.med.name}" to her list (${r.from === 'library' ? 'matched in app library' : r.from === 'ai' ? 'checked with AI web lookup' : 'could not be checked; mood watch turned on'}). Known effects: ${fx.join(', ') || 'none listed'}.` +
          (fx.includes('stops') || fx.includes('may_stop') ? ' This medicine often stops periods: ask her whether her periods have stopped, and if yes call set_periods_status with mode suppressed.' : '') +
          (r.summary ? ` Lookup summary: ${r.summary}` : ''),
      );
      return;
    }
    const out = applyTool(storeRef.current, name, args);
    if (!out) {
      agent.current?.note(`Could not apply ${name}: missing or invalid values. Ask her again simply.`);
      return;
    }
    if (out.store !== storeRef.current) update(out.store);
    if (name === 'log_relief') {
      const ev = out.store.relief[out.store.relief.length - 1];
      if (ev) remindRelief(t('relief_title'), t('rate_now'), ev.id);
    }
    setSaved((x) => [...x, out.note.replace(/^Saved( in today's log)?:?\s*/i, '').replace(/\.$/, '')].slice(-4));
    agent.current?.note(out.note);
    if (out.route) router.push(out.route as never);
  };

  const start = async () => {
    setErr('');
    setLines([]);
    setStatus('connecting');
    const treatment = store.profile.cycleMode === 'suppressed' && store.profile.treatment ? treatmentLabel(store.profile.treatment.kind) : '';
    const r = await agent.current?.start({
      publicKey: VAPI_PUBLIC_KEY,
      assistantId: VAPI_ASSISTANT_ID,
      overrides: callOverrides({ lang, t, name: store.profile.name, summary: settings.shareWithCompanion ? summarise(store) : undefined, treatment }),
    });
    if (r === 'mic-denied') {
      setStatus('idle');
      setErr(t('v_mic'));
    }
  };
  const end = () => {
    agent.current?.stop();
    setStatus('ended');
  };
  const live = status === 'live';
  const busy = status === 'connecting';
  const label = busy ? t('v_connecting') : live ? (speaking ? t('v_speaking') : muted ? t('v_muted') : t('v_listening')) : t('v_hint');

  if (!ready) {
    return (
      <View style={{ padding: 20, gap: 14 }}>
        <Orb level={0} live={false} speaking={false} />
        <View style={st.notice}>
          <P>{t('v_setup')}</P>
        </View>
        <Button wide label={t('v_type')} onPress={onType} />
      </View>
    );
  }

  return (
    <View style={{ flex: 1 }}>
      <VoiceAgent ref={agent} onEvent={onEvent} />
      <View style={{ alignItems: 'center', paddingTop: 6 }}>
        <Orb level={speaking ? level : 0} live={live} speaking={speaking} />
        <Animated.Text key={label} entering={FadeIn.duration(350)} style={st.status} accessibilityLiveRegion="polite">
          {label}
        </Animated.Text>
      </View>

      <View style={st.captions}>
        {lines.map((l, i) => (
          <Animated.View key={i} entering={FadeInUp.duration(300)} layout={LinearTransition} style={[st.cap, l.role === 'user' ? st.capUser : st.capBot, !l.final && { opacity: 0.6 }]}>
            <Text style={[st.capText, l.role === 'user' && { color: '#fff' }, lang.rtl && { writingDirection: 'rtl', textAlign: 'right' }]}>{l.text}</Text>
          </Animated.View>
        ))}
      </View>

      {saved.length > 0 && (
        <Animated.View entering={FadeInDown} style={st.saved}>
          <Text style={st.savedText}>✓ {t('v_saved')}: {saved.join(' · ')}</Text>
        </Animated.View>
      )}

      {crisis && (
        <Animated.View entering={FadeInDown} style={st.crisis}>
          <P>{t('crisis_reply')}</P>
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
            <Press onPress={() => Linking.openURL('tel:14416')} style={st.callPill}>
              <Text style={st.callPillText}>☏ Tele-MANAS 14416</Text>
            </Press>
            <Press onPress={() => Linking.openURL('tel:112')} style={[st.callPill, { backgroundColor: C.alert }]}>
              <Text style={st.callPillText}>☏ 112</Text>
            </Press>
            <Press onPress={() => router.push('/calm')} style={[st.callPill, { backgroundColor: C.sage }]}>
              <Text style={st.callPillText}>{t('q_breathe')}</Text>
            </Press>
          </View>
        </Animated.View>
      )}

      {err ? (
        <Animated.View entering={FadeIn} style={st.notice}>
          <P>{err === t('v_mic') ? err : t('v_err')}</P>
          {err !== t('v_mic') && <Tiny>{err}</Tiny>}
        </Animated.View>
      ) : null}

      <View style={st.controls}>
        {live || busy ? (
          <>
            <Press onPress={() => agent.current?.mute(!muted)} style={[st.ctrl, muted && { backgroundColor: C.blush }]} accessibilityLabel={muted ? t('v_unmute') : t('v_mute')} role="checkbox" selected={muted}>
              <MicIcon color={muted ? C.muted : C.rose} />
              {muted && (
                <Svg width={30} height={30} viewBox="0 0 24 24" style={{ position: 'absolute' }}>
                  <Path d="M4 4l16 16" stroke={C.alert} strokeWidth={2} strokeLinecap="round" />
                </Svg>
              )}
            </Press>
            <Press onPress={end} style={[st.ctrlBig, { backgroundColor: C.alert }]} accessibilityLabel={t('v_end')}>
              <Svg width={26} height={26} viewBox="0 0 24 24">
                <Rect x="6" y="6" width="12" height="12" rx="3" fill="#fff" />
              </Svg>
            </Press>
            <View style={{ width: 58 }} />
          </>
        ) : (
          <Press onPress={start} style={[st.startBtn, shadow]} accessibilityLabel={t('v_start')}>
            <LinearGradient colors={GRAD.rose} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={st.startFill}>
              <MicIcon color="#fff" />
              <Text style={st.startText}>{t('v_start')}</Text>
            </LinearGradient>
          </Press>
        )}
      </View>
      <Tiny style={{ textAlign: 'center', paddingHorizontal: 24, marginBottom: 110 }}>{t('v_private')}</Tiny>
    </View>
  );
}

const st = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 18, paddingTop: 10, paddingBottom: 10 },
  orbWrap: { width: 260, height: 260, alignItems: 'center', justifyContent: 'center', alignSelf: 'center' },
  halo: { position: 'absolute', width: 220, height: 220, borderRadius: 110, backgroundColor: '#F4DCD6' },
  orb: { width: 188, height: 188, borderRadius: 94, overflow: 'hidden', borderWidth: 1, borderColor: C.pink },
  orbFill: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  status: { fontFamily: F.serifItalic, fontSize: 18, color: C.brown, textAlign: 'center', paddingHorizontal: 28, marginTop: 4, minHeight: 26 },
  captions: { flex: 1, paddingHorizontal: 18, paddingTop: 14, justifyContent: 'flex-end', gap: 6 },
  cap: { maxWidth: '88%', borderRadius: 18, paddingVertical: 9, paddingHorizontal: 13 },
  capUser: { alignSelf: 'flex-end', backgroundColor: C.rose, borderBottomRightRadius: 6 },
  capBot: { alignSelf: 'flex-start', backgroundColor: 'rgba(255,255,255,0.95)', borderWidth: 1, borderColor: C.line, borderBottomLeftRadius: 6 },
  capText: { fontFamily: F.sans, fontSize: 14.5, lineHeight: 21, color: C.ink },
  saved: { marginHorizontal: 18, marginTop: 8, paddingVertical: 8, paddingHorizontal: 12, borderRadius: 14, backgroundColor: C.sageBg, borderWidth: 1, borderColor: '#D9E3D6' },
  savedText: { fontFamily: F.sansMed, fontSize: 13, color: '#56695A' },
  crisis: { marginHorizontal: 18, marginTop: 8, padding: 14, borderRadius: 20, backgroundColor: '#FFF6F5', borderWidth: 1, borderColor: '#EFC9C5' },
  notice: { marginHorizontal: 18, marginTop: 8, padding: 14, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.9)', borderWidth: 1, borderColor: C.line },
  controls: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 26, paddingVertical: 16 },
  ctrl: { width: 58, height: 58, borderRadius: 29, alignItems: 'center', justifyContent: 'center', backgroundColor: '#fff', borderWidth: 1, borderColor: C.line },
  ctrlBig: { width: 72, height: 72, borderRadius: 36, alignItems: 'center', justifyContent: 'center' },
  startBtn: { borderRadius: 999, overflow: 'hidden' },
  startFill: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 17, paddingHorizontal: 30, borderRadius: 999 },
  startText: { fontFamily: F.sansBold, fontSize: 16.5, color: '#fff' },
  callPill: { backgroundColor: C.rose, borderRadius: 999, paddingVertical: 8, paddingHorizontal: 14 },
  callPillText: { color: '#fff', fontFamily: F.sansBold, fontSize: 13 },
});
