import { useEffect, useRef, useState } from 'react';
import type { ScrollViewInstance } from 'react-native';
import { KeyboardAvoidingView, Linking, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import Animated, { Easing, FadeIn, FadeInDown, FadeInUp, LinearTransition, useAnimatedStyle, useSharedValue, withRepeat, withSequence, withTiming, withDelay } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path } from 'react-native-svg';
import { useSpeechRecognitionEvent } from 'expo-speech-recognition';
import { useApp } from '../../state';
import { useT } from '../../i18n';
import { askIraa, isCrisis, summarise, type ChatMsg } from '../../lib/companion';
import { speak, startListening, stopListening, stopSpeaking } from '../../lib/voice';
import { C, F, GRAD, shadow } from '../../theme';
import { H2, Input, Muted, Page, Press, Pulse, Tiny } from '../../components/ui';
import { LogoMark } from '../../components/Art';
import { MicIcon, SpeakerIcon } from '../../components/icons';

function Wave({ active }: { active: boolean }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, height: 34 }}>
      {Array.from({ length: 9 }, (_, i) => (
        <WaveBar key={i} i={i} active={active} />
      ))}
    </View>
  );
}
function WaveBar({ i, active }: { i: number; active: boolean }) {
  const h = useSharedValue(6);
  useEffect(() => {
    h.value = active ? withDelay(i * 70, withRepeat(withSequence(withTiming(10 + ((i * 7) % 22), { duration: 320 }), withTiming(6, { duration: 320 })), -1, true)) : withTiming(6);
  }, [active]); // eslint-disable-line react-hooks/exhaustive-deps
  const st = useAnimatedStyle(() => ({ height: h.value }));
  return <Animated.View style={[{ width: 4, borderRadius: 2, backgroundColor: C.rose, opacity: 0.75 }, st]} />;
}

function Typing() {
  const v = useSharedValue(0);
  useEffect(() => {
    v.value = withRepeat(withTiming(1, { duration: 900, easing: Easing.inOut(Easing.sin) }), -1, true);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const a = useAnimatedStyle(() => ({ opacity: 0.3 + v.value * 0.7 }));
  return (
    <Animated.View entering={FadeIn} style={[st.bubble, st.botBubble, { flexDirection: 'row', gap: 5 }]}>
      {[0, 1, 2].map((i) => (
        <Animated.View key={i} style={[st.dotTyping, a]} />
      ))}
    </Animated.View>
  );
}

export default function Iraa() {
  const { t, lang } = useT();
  const { store, settings } = useApp();
  const [msgs, setMsgs] = useState<ChatMsg[]>([{ role: 'assistant', text: t('iraa_greeting') }]);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [listening, setListening] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [note, setNote] = useState('');
  const scroll = useRef<ScrollViewInstance>(null);
  const voiceTurn = useRef(false);

  useEffect(() => {
    setMsgs((m) => (m.length === 1 ? [{ role: 'assistant', text: t('iraa_greeting') }] : m));
  }, [lang.code]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => () => stopSpeaking(), []);

  useSpeechRecognitionEvent('result', (e) => {
    const tr = e.results[0]?.transcript ?? '';
    setText(tr);
    if (e.isFinal && tr.trim()) {
      voiceTurn.current = true;
      send(tr);
    }
  });
  useSpeechRecognitionEvent('end', () => setListening(false));
  useSpeechRecognitionEvent('error', () => setListening(false));

  const send = async (raw?: string) => {
    const q = (raw ?? text).trim();
    if (!q || busy) return;
    setText('');
    const history: ChatMsg[] = [...msgs, { role: 'user', text: q }];
    setMsgs(history);
    setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 60);
    if (isCrisis(q)) {
      const r: ChatMsg = { role: 'assistant', text: t('crisis_reply'), crisis: true };
      setMsgs([...history, r]);
      if (settings.speakReplies || voiceTurn.current) speakReply(r.text);
      voiceTurn.current = false;
      return;
    }
    setBusy(true);
    const reply = await askIraa(history.filter((m) => m.text !== '__CRISIS__'), lang.english, settings.shareWithCompanion ? summarise(store) : undefined);
    setBusy(false);
    const r = reply.text === '__CRISIS__' ? { role: 'assistant' as const, text: t('crisis_reply'), crisis: true } : reply;
    setMsgs([...history, r]);
    setNote(reply.offline ? t('offline_note') : '');
    if (settings.speakReplies || voiceTurn.current) speakReply(r.text);
    voiceTurn.current = false;
    setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 80);
  };

  const speakReply = (s: string) => {
    setSpeaking(true);
    speak(s, lang, { onDone: () => setSpeaking(false) });
  };

  const mic = async () => {
    if (listening) {
      stopListening();
      setListening(false);
      return;
    }
    stopSpeaking();
    setSpeaking(false);
    const r = await startListening(lang);
    if (r === 'ok') setListening(true);
    else setNote(r === 'denied' ? t('mic_denied') : t('voice_unavailable'));
  };

  const sugg = ['sugg1', 'sugg2', 'sugg3', 'sugg4'];

  return (
    <Page petals={false}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Animated.View entering={FadeInDown.duration(600)} style={st.head}>
          <View style={st.avatarWrap}>
            <Pulse size={64} color={C.pink} active={speaking || busy} />
            <LinearGradient colors={GRAD.roseSoft} style={st.avatar}>
              <LogoMark size={44} />
            </LinearGradient>
          </View>
          <View style={{ flex: 1 }}>
            <H2>{t('iraa_title')}</H2>
            <Muted>{speaking ? '♪ …' : busy ? t('thinking') : t('iraa_sub')}</Muted>
          </View>
          {speaking && (
            <Press onPress={() => (stopSpeaking(), setSpeaking(false))} style={st.stopBtn} accessibilityLabel={t('stop')}>
              <Text style={st.stopText}>{t('stop')}</Text>
            </Press>
          )}
        </Animated.View>

        <ScrollView ref={scroll} contentContainerStyle={{ padding: 18, paddingBottom: 20 }} onContentSizeChange={() => scroll.current?.scrollToEnd({ animated: true })}>
          {msgs.map((m, i) => (
            <Animated.View key={i} entering={(m.role === 'user' ? FadeInUp : FadeInDown).duration(420).springify().damping(18)} layout={LinearTransition} style={{ alignItems: m.role === 'user' ? 'flex-end' : 'flex-start' }}>
              {m.role === 'user' ? (
                <LinearGradient colors={GRAD.rose} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[st.bubble, st.userBubble]}>
                  <Text style={[st.msg, { color: '#fff' }]}>{m.text}</Text>
                </LinearGradient>
              ) : (
                <View style={[st.bubble, st.botBubble, m.crisis && { borderColor: '#EFC9C5', backgroundColor: '#FFF6F5' }]}>
                  <Text style={[st.msg, lang.rtl && { writingDirection: 'rtl', textAlign: 'right' }]}>{m.text}</Text>
                  {m.crisis && (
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
                  )}
                  {i > 0 && (
                    <Press onPress={() => speakReply(m.text)} style={{ marginTop: 6, alignSelf: 'flex-start' }} accessibilityLabel="Read aloud">
                      <SpeakerIcon />
                    </Press>
                  )}
                </View>
              )}
            </Animated.View>
          ))}
          {busy && <Typing />}
          {msgs.length === 1 && (
            <View style={{ gap: 8, marginTop: 10 }}>
              {sugg.map((k, i) => (
                <Animated.View key={k} entering={FadeInDown.delay(300 + i * 100)}>
                  <Press onPress={() => send(t(k))} style={st.sugg}>
                    <Text style={st.suggText}>{t(k)}</Text>
                  </Press>
                </Animated.View>
              ))}
            </View>
          )}
          {note ? <Tiny style={{ textAlign: 'center' }}>{note}</Tiny> : null}
        </ScrollView>

        <View style={st.composer}>
          {listening ? (
            <View style={st.listenRow}>
              <Wave active />
              <Text style={st.listenText} numberOfLines={2}>
                {text || t('listening')}
              </Text>
            </View>
          ) : (
            <Input value={text} onChangeText={setText} placeholder={t('iraa_placeholder')} style={{ flex: 1, backgroundColor: '#fff' }} onSubmitEditing={() => send()} returnKeyType="send" multiline={false} />
          )}
          {text.trim() && !listening ? (
            <Press onPress={() => send()} style={[st.round, shadow]} accessibilityLabel="Send">
              <LinearGradient colors={GRAD.rose} style={st.roundInner}>
                <Svg width={20} height={20} viewBox="0 0 24 24">
                  <Path d="M4 12l16-8-6 16-2.5-6.5z" fill="#fff" />
                </Svg>
              </LinearGradient>
            </Press>
          ) : (
            <Press onPress={mic} style={st.round} accessibilityLabel={t('tap_to_talk')}>
              <Pulse size={54} color={C.pink} active={listening} />
              <LinearGradient colors={listening ? GRAD.rose : (['#FFFFFF', '#F6E4DF'] as const)} style={[st.roundInner, { borderWidth: 1, borderColor: C.pink }]}>
                <MicIcon color={listening ? '#fff' : C.rose} />
              </LinearGradient>
            </Press>
          )}
        </View>
        <Tiny style={{ textAlign: 'center', marginTop: 0, marginBottom: 100 }}>{t('iraa_disclaimer')}</Tiny>
      </KeyboardAvoidingView>
    </Page>
  );
}

const st = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 18, paddingTop: 10, paddingBottom: 8, borderBottomWidth: 1, borderBottomColor: C.line },
  avatarWrap: { width: 64, height: 64, alignItems: 'center', justifyContent: 'center' },
  avatar: { width: 58, height: 58, borderRadius: 29, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: C.pink },
  stopBtn: { paddingVertical: 7, paddingHorizontal: 14, borderRadius: 999, backgroundColor: C.blush },
  stopText: { fontFamily: F.sansBold, color: C.roseDeep, fontSize: 13 },
  bubble: { maxWidth: '86%', borderRadius: 22, paddingVertical: 12, paddingHorizontal: 15, marginVertical: 5 },
  userBubble: { borderBottomRightRadius: 6 },
  botBubble: { backgroundColor: 'rgba(255,255,255,0.95)', borderWidth: 1, borderColor: C.line, borderBottomLeftRadius: 6 },
  msg: { fontFamily: F.sans, fontSize: 15.5, lineHeight: 23, color: C.ink },
  dotTyping: { width: 8, height: 8, borderRadius: 4, backgroundColor: C.pinkDeep },
  sugg: { alignSelf: 'flex-start', backgroundColor: 'rgba(255,255,255,0.9)', borderRadius: 999, paddingVertical: 10, paddingHorizontal: 16, borderWidth: 1, borderColor: C.pink },
  suggText: { fontFamily: F.sansMed, fontSize: 14, color: C.roseDeep },
  composer: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingVertical: 10 },
  listenRow: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#fff', borderRadius: 16, paddingHorizontal: 14, minHeight: 50, borderWidth: 1, borderColor: C.pink },
  listenText: { flex: 1, fontFamily: F.sans, fontSize: 14, color: C.muted },
  round: { width: 54, height: 54, alignItems: 'center', justifyContent: 'center', borderRadius: 27 },
  roundInner: { width: 50, height: 50, borderRadius: 25, alignItems: 'center', justifyContent: 'center' },
  callPill: { backgroundColor: C.rose, borderRadius: 999, paddingVertical: 8, paddingHorizontal: 14 },
  callPillText: { color: '#fff', fontFamily: F.sansBold, fontSize: 13 },
});
