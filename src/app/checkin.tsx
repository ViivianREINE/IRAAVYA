import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import Animated, { FadeInRight, FadeOutLeft, useAnimatedStyle, withTiming } from 'react-native-reanimated';
import type { MindCheck } from '../lib/types';
import { gadBand, needsDoctorNudge, needsSafetyCard, phqBand, sum } from '../lib/mind';
import { iso, uid } from '../lib/dates';
import { useApp } from '../state';
import { useT } from '../i18n';
import { C, F } from '../theme';
import { Button, Card, Muted, P, Page, Press, Scroll, Tiny, TopBar } from '../components/ui';
import { HelpCard } from '../components/charts';

const KEYS = ['phq1', 'phq2', 'phq3', 'phq4', 'phq5', 'phq6', 'phq7', 'phq8', 'phq9', 'gad1', 'gad2', 'gad3', 'gad4', 'gad5', 'gad6', 'gad7'];

export default function CheckIn() {
  const { t, lang } = useT();
  const { addCheck } = useApp();
  const [i, setI] = useState(0);
  const [ans, setAns] = useState<number[]>([]);
  const [done, setDone] = useState<MindCheck | null>(null);
  const bar = useAnimatedStyle(() => ({ width: withTiming(`${((i + 1) / KEYS.length) * 100}%`, { duration: 400 }) }));

  const pick = (v: number) => {
    const next = [...ans];
    next[i] = v;
    setAns(next);
    if (i < KEYS.length - 1) setTimeout(() => setI(i + 1), 180);
    else {
      const c: MindCheck = { id: uid(), date: iso(), phq9: next.slice(0, 9), gad7: next.slice(9) };
      addCheck(c);
      setDone(c);
    }
  };

  if (done) {
    const safety = needsSafetyCard(done);
    return (
      <Page>
        <TopBar title={t('your_checkin')} />
        <Scroll>
          <Card tone={safety ? 'alert' : 'beige'} title={t('your_checkin')}>
            <P>
              {t('phq_score')}: <Text style={st.b}>{sum(done.phq9)}</Text> · {t(`b_${phqBand(sum(done.phq9))}`)}
            </P>
            <P>
              {t('gad_score')}: <Text style={st.b}>{sum(done.gad7)}</Text> · {t(`b_${gadBand(sum(done.gad7))}`)}
            </P>
            {needsDoctorNudge(done) && <P style={{ marginTop: 8 }}>{t('doctor_nudge')}</P>}
            {!needsDoctorNudge(done) && !safety && <P style={{ marginTop: 8 }}>{t('keep_going')}</P>}
          </Card>
          {safety && <HelpCard urgent delay={150} />}
          <View style={{ marginTop: 12 }}>
            <Button wide kind={safety ? 'ghost' : 'primary'} label={t('calm_btn')} onPress={() => router.replace('/calm')} />
          </View>
        </Scroll>
      </Page>
    );
  }

  return (
    <Page>
      <TopBar title={t('weekly_title')} right={<Muted>{t('q_of', { i: i + 1, n: KEYS.length })}</Muted>} />
      <View style={st.track}>
        <Animated.View style={[st.fill, bar]} />
      </View>
      <Scroll>
        <Muted>{t('phq_intro')}</Muted>
        <Animated.View key={i} entering={FadeInRight.duration(380)} exiting={FadeOutLeft.duration(160)}>
          <Text style={[st.q, lang.rtl && { textAlign: 'right' }]}>{t(KEYS[i])}</Text>
          <View style={{ gap: 10 }}>
            {[0, 1, 2, 3].map((v) => (
              <Press key={v} onPress={() => pick(v)} style={[st.ans, ans[i] === v && st.ansOn]} role="radio" selected={ans[i] === v}>
                <View style={[st.radio, ans[i] === v && { borderColor: '#fff', backgroundColor: C.rose }]} />
                <Text style={[st.ansT, ans[i] === v && { color: '#fff' }]}>{t(`a${v}`)}</Text>
              </Press>
            ))}
          </View>
        </Animated.View>
        {i > 0 && (
          <View style={{ marginTop: 18 }}>
            <Button kind="ghost" small label={t('back')} onPress={() => setI(i - 1)} />
          </View>
        )}
        <Tiny style={{ marginTop: 24 }}>{t('screen_note')}</Tiny>
      </Scroll>
    </Page>
  );
}

const st = StyleSheet.create({
  track: { height: 4, backgroundColor: C.line, marginHorizontal: 20, borderRadius: 2, overflow: 'hidden' },
  fill: { height: 4, backgroundColor: C.rose },
  q: { fontFamily: F.serifMed, fontSize: 24, lineHeight: 32, color: C.ink, marginVertical: 22, minHeight: 100 },
  ans: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: 'rgba(255,255,255,0.92)', borderRadius: 20, padding: 16, borderWidth: 1, borderColor: C.line },
  ansOn: { backgroundColor: C.rose, borderColor: C.rose },
  radio: { width: 20, height: 20, borderRadius: 10, borderWidth: 1.5, borderColor: C.pinkDeep },
  ansT: { fontFamily: F.sansMed, fontSize: 15.5, color: C.ink, flex: 1 },
  b: { fontFamily: F.sansBold },
});
