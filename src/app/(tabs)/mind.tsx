import { useEffect, useRef } from 'react';
import { ScrollView, StyleSheet, Text, View, type ScrollViewInstance } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useApp } from '../../state';
import { useT, fmtDate } from '../../i18n';
import { medMood, phqBand, gadBand, sum } from '../../lib/mind';
import { moodByPhase } from '../../lib/insights';
import { C, F, shadow } from '../../theme';
import { Card, H1, Muted, P, Page, Press, Tiny } from '../../components/ui';
import { HelpCard, Legend, PainMoodChart } from '../../components/charts';
import { Lotus } from '../../components/Art';

export default function Mind() {
  const { store } = useApp();
  const { t, lang } = useT();
  const { help } = useLocalSearchParams<{ help?: string }>();
  const scroll = useRef<ScrollViewInstance>(null);
  const helpY = useRef(0);
  useEffect(() => {
    if (help) setTimeout(() => scroll.current?.scrollTo({ y: helpY.current, animated: true }), 500);
  }, [help]);

  const watched = store.profile.meds.filter((m) => m.watchMood);
  const results = watched.map((m) => medMood(m, store.logs, store.checks));
  const phases = moodByPhase(store.logs).filter((p) => p.avg !== null);
  const lowDays = store.logs.slice(-14).filter((l) => l.mood !== null && l.mood <= 2).length;
  const latest = store.checks[store.checks.length - 1];

  return (
    <Page>
      <ScrollView ref={scroll} contentContainerStyle={{ padding: 20, paddingBottom: 130 }} showsVerticalScrollIndicator={false}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' }}>
          <H1>{t('mind_title')}</H1>
          <Animated.View entering={FadeIn.duration(900)}>
            <Lotus size={74} />
          </Animated.View>
        </View>
        <Muted style={{ marginBottom: 6 }}>{t('mind_sub')}</Muted>

        <View style={st.duo}>
          <Press onPress={() => router.push('/checkin')} style={[st.tile, shadow, { backgroundColor: '#F6E4DF' }]}>
            <Text style={st.tileT}>{t('weekly_btn')}</Text>
            <Muted>{latest ? `PHQ-9 ${sum(latest.phq9)} · GAD-7 ${sum(latest.gad7)}` : t('weekly_btn_sub')}</Muted>
          </Press>
          <Press onPress={() => router.push('/calm')} style={[st.tile, shadow, { backgroundColor: '#EFE3D3' }]}>
            <Text style={st.tileT}>{t('calm_btn')}</Text>
            <Muted>{t('calm_btn_sub')}</Muted>
          </Press>
        </View>

        {watched.length > 0 && (
          <Card title={t('watch_title')} sub={t('watch_sub')} tone="rose" delay={100}>
            {results.map((r) => (
              <View key={r.med.id} style={st.watch}>
                <View style={st.between}>
                  <Text style={st.medName}>{r.med.name}</Text>
                  <View style={[st.pill, r.status === 'lower' && { backgroundColor: '#F4D6D2' }, r.status === 'better' && { backgroundColor: '#E6EEE6' }]}>
                    <Text style={[st.pillT, r.status === 'lower' && { color: C.alert }]}>{t(r.status === 'lower' ? 'st_lower' : r.status === 'better' ? 'st_better' : r.status === 'similar' ? 'st_similar' : 'st_more')}</Text>
                  </View>
                </View>
                <Muted>
                  {t('started_when')} {fmtDate(lang.code, r.med.startDate, { day: 'numeric', month: 'short', year: 'numeric' })}
                </Muted>
                <View style={st.ba}>
                  <View>
                    <Muted style={{ fontSize: 12 }}>{t('before3w')}</Muted>
                    <Text style={st.big}>{r.before === null ? '–' : r.before.toFixed(1)}</Text>
                    <Muted style={{ fontSize: 12 }}>{t('n_days', { n: r.nBefore })}</Muted>
                  </View>
                  <Text style={{ color: C.muted, fontSize: 20 }}>→</Text>
                  <View>
                    <Muted style={{ fontSize: 12 }}>{t('since')}</Muted>
                    <Text style={[st.big, r.status === 'lower' && { color: C.alert }]}>{r.after === null ? '–' : r.after.toFixed(1)}</Text>
                    <Muted style={{ fontSize: 12 }}>{t('n_days', { n: r.nAfter })}</Muted>
                  </View>
                  {r.phqBefore !== null && r.phqAfter !== null && (
                    <View>
                      <Muted style={{ fontSize: 12 }}>PHQ-9</Muted>
                      <Text style={st.big}>
                        {r.phqBefore} → {r.phqAfter}
                      </Text>
                    </View>
                  )}
                </View>
                {r.status === 'lower' && (
                  <View style={st.note}>
                    <P>{t('low_note')}</P>
                  </View>
                )}
              </View>
            ))}
            <PainMoodChart logs={store.logs} days={90} medStart={watched[0]?.startDate} />
            <Legend med />
          </Card>
        )}

        {phases.length > 1 && (
          <Card title={t('phase_title')} sub={t('phase_sub')} delay={200}>
            <View style={st.phases}>
              {phases.map((p) => (
                <View key={p.phase} style={{ alignItems: 'center', flex: 1 }}>
                  <Text style={st.big}>{p.avg!.toFixed(1)}</Text>
                  <Muted style={{ fontSize: 12 }}>{p.phase === 'period' ? t('ph_period') : p.phase === 'first half' ? t('first_half') : t('second_half')}</Muted>
                </View>
              ))}
            </View>
            <Tiny>{t('pmdd_note')}</Tiny>
          </Card>
        )}

        {lowDays >= 5 && (
          <Card tone="beige" delay={250}>
            <P>{t('lowdays_note', { n: lowDays })}</P>
          </Card>
        )}

        {store.checks.length > 0 && (
          <Card title={t('past')} delay={300}>
            {[...store.checks]
              .reverse()
              .slice(0, 6)
              .map((c) => (
                <View key={c.id} style={[st.between, st.row]}>
                  <Text style={st.rowT}>{fmtDate(lang.code, c.date)}</Text>
                  <Muted>
                    PHQ-9 {sum(c.phq9)} · {t(`b_${phqBand(sum(c.phq9))}`)} / GAD-7 {sum(c.gad7)} · {t(`b_${gadBand(sum(c.gad7))}`)}
                  </Muted>
                </View>
              ))}
          </Card>
        )}

        <View onLayout={(e) => (helpY.current = e.nativeEvent.layout.y)}>
          <HelpCard delay={350} />
        </View>
      </ScrollView>
    </Page>
  );
}

const st = StyleSheet.create({
  duo: { flexDirection: 'row', gap: 12, marginVertical: 10 },
  tile: { flex: 1, borderRadius: 24, padding: 16, minHeight: 96, borderWidth: 1, borderColor: C.line },
  tileT: { fontFamily: F.serifMed, fontSize: 17, color: C.ink, marginBottom: 4 },
  watch: { paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: C.line, marginBottom: 6 },
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  medName: { fontFamily: F.sansBold, fontSize: 15, color: C.ink, flex: 1 },
  pill: { backgroundColor: C.bg2, borderRadius: 999, paddingVertical: 4, paddingHorizontal: 10 },
  pillT: { fontFamily: F.sansMed, fontSize: 12, color: C.brown },
  ba: { flexDirection: 'row', alignItems: 'center', gap: 16, marginTop: 10 },
  big: { fontFamily: F.serifMed, fontSize: 26, color: C.ink },
  note: { backgroundColor: 'rgba(255,255,255,0.8)', borderRadius: 16, padding: 12, marginTop: 10 },
  phases: { flexDirection: 'row', marginTop: 6 },
  row: { paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: C.line },
  rowT: { fontFamily: F.sansMed, fontSize: 14, color: C.ink },
});
