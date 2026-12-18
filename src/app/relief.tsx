import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { RELIEF_METHODS, type ReliefMethod } from '../lib/types';
import { iso, nowTime, uid } from '../lib/dates';
import { reliefStats } from '../lib/insights';
import { remindRelief } from '../lib/notify';
import { useApp } from '../state';
import { useT, fmtDate } from '../i18n';
import { C, F } from '../theme';
import { Button, Card, Input, Muted, PainScale, Page, Press, Scroll, TopBar } from '../components/ui';
import { Bars } from '../components/charts';
import Svg, { Path, Circle, Rect } from 'react-native-svg';

const ICON: Record<ReliefMethod, React.ReactNode> = {
  painkiller: <Rect x={5} y={9} width={14} height={6} rx={3} fill="#D8A7A7" />,
  hotWaterBag: <Path d="M8 6h8v2c2 1 3 3 3 6a7 7 0 01-14 0c0-3 1-5 3-6z" fill="#E8B4AC" />,
  heatPatch: <Rect x={5} y={7} width={14} height={10} rx={4} fill="#E8C9B0" />,
  tens: <Path d="M13 3L6 13h5l-1 8 7-10h-5z" fill="#C9A27E" />,
  rest: <Path d="M17 14a6 6 0 01-8-8 7 7 0 108 8z" fill="#D8A7A7" />,
  yoga: <Path d="M12 5a2 2 0 110 4 2 2 0 010-4zM5 13l7-2 7 2M12 11v4l-4 5M12 15l4 5" stroke="#B76E79" strokeWidth={1.6} fill="none" strokeLinecap="round" />,
  warmDrink: <Path d="M6 9h10v5a5 5 0 01-10 0zM16 10h2a2 2 0 010 4h-2M9 4c0 1 1 1 1 2M12 4c0 1 1 1 1 2" stroke="#B76E79" strokeWidth={1.6} fill="none" />,
  shower: <Path d="M6 8a6 6 0 0112 0zM8 12v2M12 12v3M16 12v2M10 17v1M14 17v1" stroke="#B76E79" strokeWidth={1.6} fill="none" strokeLinecap="round" />,
  other: <Circle cx={12} cy={12} r={5} fill="#E8C4C0" />,
};

export default function Relief() {
  const { t, lang } = useT();
  const { store, saveRelief } = useApp();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const pending = id ? store.relief.find((r) => r.id === id) : undefined;
  const [method, setMethod] = useState<ReliefMethod | null>(null);
  const [detail, setDetail] = useState('');
  const [before, setBefore] = useState<number | null>(null);
  const [after, setAfter] = useState<number | null>(null);
  const [msg, setMsg] = useState('');
  const stats = reliefStats(store.relief).filter((s) => s.rated);
  const recent = [...store.relief].sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time)).slice(0, 6);

  if (pending) {
    return (
      <Page>
        <TopBar title={t('how_now')} />
        <Scroll>
          <Muted>{t('before_was', { method: t(`r_${pending.method}`).toLowerCase(), n: pending.painBefore })}</Muted>
          <Card>
            <PainScale value={after} onChange={setAfter} label={t('pain_after')} />
          </Card>
          <Button wide label={t('save')} disabled={after === null} onPress={() => (saveRelief({ ...pending, painAfter: after }), router.back())} />
        </Scroll>
      </Page>
    );
  }

  const add = (withAfter: boolean) => {
    if (!method || before === null) return;
    const ev = { id: uid(), date: iso(), time: nowTime(), method, detail: detail.trim(), painBefore: before, painAfter: withAfter ? after : null };
    saveRelief(ev);
    if (!withAfter) remindRelief('IRAAVYA', t('rate_now_q', { method: t(`r_${method}`).toLowerCase(), n: before }), ev.id);
    setMsg(withAfter ? t('saved') : t('relief_saved'));
    setMethod(null);
    setDetail('');
    setBefore(null);
    setAfter(null);
  };

  return (
    <Page>
      <TopBar title={t('relief_title')} />
      <Scroll>
        <Muted>{t('relief_sub')}</Muted>
        <Card title={t('pain_now')} delay={50}>
          <PainScale value={before} onChange={setBefore} label={t('pain_before')} />
        </Card>
        <Card title={t('trying')} delay={100}>
          <View style={st.grid}>
            {RELIEF_METHODS.map((m, i) => (
              <Animated.View key={m} entering={FadeInDown.delay(120 + i * 40)} style={{ width: '31.5%' }}>
                <Press onPress={() => setMethod(m)} style={[st.opt, method === m && st.optOn]} role="radio" selected={method === m}>
                  <Svg width={30} height={30} viewBox="0 0 24 24">
                    {ICON[m]}
                  </Svg>
                  <Text style={[st.optT, method === m && { color: '#fff' }]} numberOfLines={2}>
                    {t(`r_${m}`)}
                  </Text>
                </Press>
              </Animated.View>
            ))}
          </View>
          {method && <Input value={detail} onChangeText={setDetail} placeholder={t('relief_detail')} style={{ marginTop: 12 }} />}
        </Card>
        {method && before !== null && (
          <Card title={t('effect_q')} sub={t('effect_sub')} tone="rose">
            <PainScale value={after} onChange={setAfter} label={t('pain_after')} />
            <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 10, marginTop: 14 }}>
              <Button small kind="ghost" label={t('rate_later')} onPress={() => add(false)} />
              <Button small label={t('save_both')} disabled={after === null} onPress={() => add(true)} />
            </View>
          </Card>
        )}
        {msg ? (
          <Animated.View entering={FadeIn} style={st.toast}>
            <Text style={st.toastT}>{msg}</Text>
          </Animated.View>
        ) : null}
        {stats.length > 0 && (
          <Card title={t('works_title')} sub={t('works_sub')} tone="beige">
            <Bars rows={stats.map((s) => ({ label: t(`r_${s.method}`), value: Math.round(s.avgDrop * 10) / 10, note: `· ${s.rated}×` }))} max={Math.max(...stats.map((s) => s.avgDrop), 1)} />
          </Card>
        )}
        {recent.length > 0 && (
          <Card title={t('recent')}>
            {recent.map((r) => (
              <View key={r.id} style={st.row}>
                <Text style={st.rowT} numberOfLines={1}>
                  {t(`r_${r.method}`)}
                  {r.detail ? ` · ${r.detail}` : ''}
                </Text>
                <Muted>
                  {fmtDate(lang.code, r.date)} · {r.painBefore} → {r.painAfter ?? '?'}
                </Muted>
              </View>
            ))}
          </Card>
        )}
      </Scroll>
    </Page>
  );
}

const st = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10, marginTop: 6 },
  opt: { alignItems: 'center', backgroundColor: '#fff', borderRadius: 20, paddingVertical: 14, paddingHorizontal: 4, borderWidth: 1, borderColor: C.line, minHeight: 96, gap: 6 },
  optOn: { backgroundColor: C.rose, borderColor: C.rose },
  optT: { fontFamily: F.sansMed, fontSize: 12, color: C.ink, textAlign: 'center' },
  toast: { backgroundColor: C.blush, borderRadius: 16, padding: 12, marginVertical: 6 },
  toastT: { fontFamily: F.sansMed, color: C.roseDeep, fontSize: 14 },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: 8, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: C.line },
  rowT: { fontFamily: F.sansMed, fontSize: 14, color: C.ink, flex: 1 },
});
