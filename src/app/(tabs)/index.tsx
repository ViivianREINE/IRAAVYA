import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { router } from 'expo-router';
import Animated, { FadeIn, FadeInDown, FadeInUp } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, Path } from 'react-native-svg';
import { useApp } from '../../state';
import { useT, fmtDate } from '../../i18n';
import { predict, periods, pbacDay, treatmentStats } from '../../lib/cycle';
import { iso, daysBetween } from '../../lib/dates';
import { sum } from '../../lib/mind';
import { C, F, GRAD, shadow } from '../../theme';
import { Button, Card, Muted, P, Page, Press, Scroll, MoodFace } from '../../components/ui';
import { CycleRing } from '../../components/charts';
import { Branch } from '../../components/Art';
import { LangButton } from '../../components/LangButton';
import { GetAppCard } from '../../components/GetAppCard';

export default function Today() {
  const { store } = useApp();
  const { t, lang } = useT();
  const { width } = useWindowDimensions();
  const cardW = width >= 700 ? '23.6%' : '48.5%';
  const today = iso();
  const p = predict(store.profile, store.logs, today);
  const log = store.logs.find((l) => l.date === today);
  const pending = store.relief.filter((r) => r.painAfter === null);
  const last = store.checks[store.checks.length - 1];
  const due = !last || daysBetween(last.date, today) >= 7;
  const ps = periods(store.logs);
  const cur = ps[ps.length - 1];
  const pbac = cur && p.onPeriod ? cur.pbac : null;
  void pbacDay;
  const h = new Date().getHours();
  const greet = h < 12 ? t('greet_morning') : h < 17 ? t('greet_afternoon') : t('greet_evening');
  const frac = p.cycleDay ? p.cycleDay / p.typical : 0;
  const suppressed = store.profile.cycleMode === 'suppressed';
  const tx = suppressed ? treatmentStats(store.profile, store.logs, today) : null;
  const ringFrac = tx ? Math.max(0, (30 - tx.breakthrough30) / 30) : frac;
  const fd = (s: string | null) => (s ? fmtDate(lang.code, s, { day: 'numeric', month: 'long' }) : '');

  return (
    <Page>
      <Scroll>
        <Animated.View entering={FadeIn.duration(600)} style={s.header}>
          <View style={{ flex: 1 }}>
            <Muted>{fmtDate(lang.code, today, { weekday: 'long', day: 'numeric', month: 'long' })}</Muted>
            <Text style={s.greet}>
              {greet}
              {store.profile.name ? `,\n${store.profile.name}` : ''}
            </Text>
          </View>
          <View style={{ flexDirection: 'row', gap: 8 }}>
          <LangButton />
          <Press onPress={() => router.push('/more')} style={s.menu} accessibilityLabel={t('more')}>
            <Svg width={22} height={22} viewBox="0 0 24 24">
              <Circle cx="5" cy="12" r="1.8" fill={C.brown} />
              <Circle cx="12" cy="12" r="1.8" fill={C.brown} />
              <Circle cx="19" cy="12" r="1.8" fill={C.brown} />
            </Svg>
          </Press>
          </View>
        </Animated.View>

        <Animated.View entering={FadeInUp.delay(150).duration(800)} style={{ alignItems: 'center', marginVertical: 10 }}>
          <View style={{ position: 'absolute', top: 10, left: -10, opacity: 0.6 }}>
            <Branch width={120} />
          </View>
          <View style={{ position: 'absolute', bottom: 0, right: -14, opacity: 0.6 }}>
            <Branch width={110} flip />
          </View>
          <CycleRing frac={ringFrac}>
            {tx ? (
              <View style={{ alignItems: 'center', paddingHorizontal: 30 }}>
                <Muted>{t('tx_mode')}</Muted>
                {tx.dayOnTreatment !== null ? (
                  <>
                    <Animated.Text entering={FadeIn.delay(700).duration(900)} style={s.day}>
                      {tx.dayOnTreatment}
                    </Animated.Text>
                    <Text style={s.phase}>{t('tx_day')}</Text>
                  </>
                ) : (
                  <Text style={[s.phase, { textAlign: 'center', marginTop: 8 }]}>{t(`tx_k_${store.profile.treatment?.kind ?? 'other'}`)}</Text>
                )}
              </View>
            ) : p.cycleDay ? (
              <View style={{ alignItems: 'center' }}>
                <Muted>{t('cycle_day')}</Muted>
                <Animated.Text entering={FadeIn.delay(700).duration(900)} style={s.day}>
                  {p.cycleDay}
                </Animated.Text>
                <Text style={s.phase}>{t(`ph_${p.phase}`)}</Text>
              </View>
            ) : (
              <View style={{ alignItems: 'center', paddingHorizontal: 40 }}>
                <Text style={[s.phase, { textAlign: 'center' }]}>{t('no_period')}</Text>
                <Muted style={{ textAlign: 'center' }}>{t('no_period_sub')}</Muted>
              </View>
            )}
          </CycleRing>
        </Animated.View>

        {tx && (
          <Animated.View entering={FadeInDown.delay(300)} style={[s.nextPill, tx.heavyRecent && { backgroundColor: '#F6DEDA' }]}>
            <Text style={s.nextText}>
              {tx.bleedingToday ? t('tx_bleed_today') : tx.bleedFreeDays !== null ? t('tx_bleed_free', { n: tx.bleedFreeDays }) : t('tx_none_yet')}
              {' · '}
              {t('tx_bt30', { n: tx.breakthrough30 })}
            </Text>
          </Animated.View>
        )}
        {tx && (
          <Card tone={tx.heavyRecent ? 'rose' : 'beige'} delay={350}>
            <P>{tx.heavyRecent ? t('tx_heavy') : t('tx_note')}</P>
          </Card>
        )}
        {!tx && p.nextLikely && !p.onPeriod && (
          <Animated.View entering={FadeInDown.delay(300)} style={s.nextPill}>
            <Text style={s.nextText}>{p.phase === 'late' || p.nextLikely < today ? t('late_note') : p.variable ? t('next_range', { a: fd(p.nextEarliest), b: fd(p.nextLatest) }) : t('next_around', { date: fd(p.nextLikely) })}</Text>
          </Animated.View>
        )}
        {pbac !== null && (
          <Animated.View entering={FadeInDown.delay(300)} style={[s.nextPill, pbac >= 100 && { backgroundColor: '#F6DEDA' }]}>
            <Text style={s.nextText}>
              {t('pbac_line', { n: pbac })} · {pbac >= 100 ? t('pbac_heavy') : t('pbac_ok')}
            </Text>
          </Animated.View>
        )}

        <View style={s.quick}>
          {[
            { k: 'log', title: log ? t('q_edit') : t('q_log'), sub: log ? `${log.pain !== null ? `${t('pain')} ${log.pain}` : t('saved')}` : t('q_log_sub'), colors: ['#FFFFFF', '#F6E1DB'] as const, go: () => router.push('/log'), icon: 'M5 19h4l10-10-4-4L5 15v4zM13 7l4 4' },
            { k: 'pain', title: t('q_pain'), sub: t('q_pain_sub'), colors: ['#FFFFFF', '#F2E6D8'] as const, go: () => router.push('/relief'), icon: 'M12 3c3 4 6 6.5 6 10.5A6 6 0 016 13.5C6 9.5 9 7 12 3z' },
            { k: 'talk', title: t('q_talk'), sub: t('q_talk_sub'), colors: ['#FFFFFF', '#F4DCDD'] as const, go: () => router.push('/iraa'), icon: 'M4 12c0-4.4 3.6-8 8-8s8 3.6 8 8-3.6 8-8 8c-1.4 0-2.7-.3-3.8-1L4 20l1-3.8C4.4 15 4 13.5 4 12z' },
            { k: 'breathe', title: t('q_breathe'), sub: t('q_breathe_sub'), colors: ['#FFFFFF', '#EEE6DA'] as const, go: () => router.push('/calm'), icon: 'M12 4a8 8 0 100 16 8 8 0 000-16zm0 4a4 4 0 110 8 4 4 0 010-8z' },
          ].map((q, i) => (
            <Animated.View key={q.k} entering={FadeInDown.delay(400 + i * 90).springify().damping(16)} style={{ width: cardW }}>
              <Press onPress={q.go} style={[s.qCard, shadow]} accessibilityLabel={q.title}>
                <LinearGradient colors={q.colors} style={[StyleSheet.absoluteFill, { borderRadius: 24 }]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} />
                <View style={s.qIcon}>
                  <Svg width={20} height={20} viewBox="0 0 24 24">
                    <Path d={q.icon} fill="none" stroke={C.rose} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" />
                  </Svg>
                </View>
                <Text style={s.qTitle}>{q.title}</Text>
                <Muted style={{ fontSize: 12.5 }}>{q.sub}</Muted>
              </Press>
            </Animated.View>
          ))}
        </View>

        {pending.map((r, i) => (
          <Card key={r.id} tone="rose" delay={600 + i * 80}>
            <P>{t('rate_now_q', { method: t(`r_${r.method}`).toLowerCase(), n: r.painBefore })}</P>
            <View style={{ marginTop: 10 }}>
              <Button small label={t('rate_now')} onPress={() => router.push({ pathname: '/relief', params: { id: r.id } })} />
            </View>
          </Card>
        ))}

        {log?.mood != null && (
          <Card delay={650}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
              <MoodFace v={log.mood} size={42} />
              <P style={{ flex: 1 }}>{t('thanks_checkin')}</P>
            </View>
          </Card>
        )}

        {due && (
          <Card tone="beige" title={t('weekly_title')} sub={t('weekly_sub') + (last ? ` PHQ-9 ${sum(last.phq9)} · GAD-7 ${sum(last.gad7)}` : '')} delay={700}>
            <View style={{ marginTop: 6 }}>
              <Button small kind="soft" label={t('start_checkin')} onPress={() => router.push('/checkin')} />
            </View>
          </Card>
        )}

        <Press onPress={() => router.push({ pathname: '/mind', params: { help: '1' } })} style={{ paddingVertical: 14 }}>
          <Text style={s.help}>{t('help_link')} →</Text>
        </Press>
        <GetAppCard />
      </Scroll>
    </Page>
  );
}

const s = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'flex-start' },
  greet: { fontFamily: F.serifMed, fontSize: 30, lineHeight: 37, color: C.ink, marginTop: 2 },
  menu: { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.85)', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: C.line },
  day: { fontFamily: F.serif, fontSize: 64, lineHeight: 72, color: C.ink },
  phase: { fontFamily: F.sansBold, fontSize: 13.5, color: C.rose },
  nextPill: { alignSelf: 'center', backgroundColor: 'rgba(255,255,255,0.8)', borderRadius: 18, paddingVertical: 10, paddingHorizontal: 16, marginTop: 6, borderWidth: 1, borderColor: C.line, maxWidth: 360 },
  nextText: { fontFamily: F.sans, fontSize: 13.5, color: C.brown, textAlign: 'center', lineHeight: 19 },
  quick: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 12, marginTop: 18, marginBottom: 6 },
  qCard: { borderRadius: 24, padding: 16, minHeight: 128, borderWidth: 1, borderColor: C.line, overflow: 'hidden', backgroundColor: '#fff' },
  qIcon: { width: 38, height: 38, borderRadius: 19, backgroundColor: 'rgba(255,255,255,0.9)', alignItems: 'center', justifyContent: 'center', marginBottom: 12, borderWidth: 1, borderColor: C.line },
  qTitle: { fontFamily: F.sansBold, fontSize: 15, color: C.ink, marginBottom: 2 },
  help: { fontFamily: F.sansBold, fontSize: 14, color: C.roseDeep, textAlign: 'center' },
});
