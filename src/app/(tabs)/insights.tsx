import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown, ZoomIn } from 'react-native-reanimated';
import { useApp } from '../../state';
import { useT, fmtDate } from '../../i18n';
import { PBAC_HEAVY, cycleLengths, periods, predict } from '../../lib/cycle';
import { reliefStats, symptomCounts } from '../../lib/insights';
import { C, F, shadow } from '../../theme';
import { Card, H1, Muted, P, Page, Scroll } from '../../components/ui';
import { Bars, Legend, PainMoodChart } from '../../components/charts';
import { MoonGarden } from '../../components/Art';

export default function Insights() {
  const { store } = useApp();
  const { t, lang } = useT();
  const ps = periods(store.logs);
  const lens = cycleLengths(ps);
  const pr = predict(store.profile, store.logs);
  const rel = reliefStats(store.relief).filter((r) => r.rated);
  const sym = symptomCounts(store.logs.slice(-90)).slice(0, 8);
  const l90 = store.logs.slice(-90);
  const heavy = ps.filter((p) => p.pbac >= PBAC_HEAVY).length;

  if (store.logs.length < 3)
    return (
      <Page>
        <Scroll>
          <H1>{t('ins_title')}</H1>
          <Animated.View entering={ZoomIn.springify()} style={{ alignItems: 'center', marginVertical: 30 }}>
            <MoonGarden size={190} />
          </Animated.View>
          <P style={{ textAlign: 'center' }}>{t('ins_empty')}</P>
        </Scroll>
      </Page>
    );

  const stats = [
    [pr.basedOn === 'history' ? String(pr.typical) : '–', t('usual_cycle')],
    [String(l90.filter((l) => (l.pain ?? 0) >= 4).length), t('pain_days')],
    [String(l90.filter((l) => l.missedActivity).length), t('missed_days')],
  ];

  return (
    <Page>
      <Scroll bottom={130}>
        <H1>{t('ins_title')}</H1>
        <View style={st.stats}>
          {stats.map(([v, l], i) => (
            <Animated.View key={l} entering={FadeInDown.delay(i * 100).springify()} style={[st.stat, shadow]}>
              <Text style={st.statV}>{v}</Text>
              <Muted style={{ fontSize: 11.5, textAlign: 'center' }}>{l}</Muted>
            </Animated.View>
          ))}
        </View>
        <Card title={t('chart_title')} delay={150}>
          <PainMoodChart logs={store.logs} days={60} />
          <Legend />
        </Card>
        {ps.length > 0 && (
          <Card title={t('periods_title')} sub={t('periods_sub')} tone="rose" delay={250}>
            <Bars rows={ps.slice(-6).map((p) => ({ label: `${fmtDate(lang.code, p.start)} · ${p.days}d`, value: p.pbac, note: p.pbac >= PBAC_HEAVY ? t('heavy') : '' }))} max={Math.max(150, ...ps.map((p) => p.pbac))} />
            {heavy > 0 && (
              <View style={st.note}>
                <P>{t('heavy_count', { n: heavy })}</P>
              </View>
            )}
            {lens.length > 0 && <Muted style={{ marginTop: 10 }}>{t('cycle_lengths', { list: lens.slice(-6).join(', ') }) + (pr.variable ? ` · ${t('varies')}` : '')}</Muted>}
          </Card>
        )}
        {rel.length > 0 && (
          <Card title={t('works_title')} sub={t('works_sub')} tone="beige" delay={350}>
            <Bars rows={rel.map((r) => ({ label: t(`r_${r.method}`), value: Math.round(r.avgDrop * 10) / 10, note: `· ${r.rated}×` }))} max={Math.max(...rel.map((r) => r.avgDrop), 1)} />
          </Card>
        )}
        {sym.length > 0 && (
          <Card title={t('top_symptoms')} sub={t('top_symptoms_sub')} delay={450}>
            <Bars rows={sym.map(([k, n]) => ({ label: t(`s_${k}`), value: n }))} max={Math.max(...sym.map(([, n]) => n))} />
          </Card>
        )}
      </Scroll>
    </Page>
  );
}

const st = StyleSheet.create({
  stats: { flexDirection: 'row', gap: 10, marginVertical: 12 },
  stat: { flex: 1, backgroundColor: 'rgba(255,255,255,0.92)', borderRadius: 22, paddingVertical: 14, paddingHorizontal: 8, alignItems: 'center', borderWidth: 1, borderColor: C.line },
  statV: { fontFamily: F.serifMed, fontSize: 30, color: C.roseDeep },
  note: { backgroundColor: 'rgba(255,255,255,0.85)', borderRadius: 16, padding: 12, marginTop: 12 },
});
