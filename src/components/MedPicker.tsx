// Medicine picker: searchable library (generic + Indian/global brands), effects as plain chips,
// and "add your own" with AI lookup that adapts the app (treatment mode, mood watch, warnings).
import { useMemo, useState } from 'react';
import { ActivityIndicator, Linking, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, LinearTransition } from 'react-native-reanimated';
import type { Medication } from '../lib/types';
import { MED_GROUPS, MEDS, effectsOf, medById, searchMeds, type Effect, type MedInfo } from '../lib/meds';
import { lookupMedicine } from '../lib/medlookup';
import { addDays, iso } from '../lib/dates';
import { useT, fmtDate } from '../i18n';
import { C, F } from '../theme';
import { Button, Input, Muted, P, Press, Tiny } from './ui';

const AGO = [0, 7, 30, 90, 180, 365];
const WARN: Effect[] = ['mood', 'impulse', 'clot', 'preg', 'dependence', 'bone'];

export function EffectChips({ effects }: { effects: Effect[] }) {
  const { t } = useT();
  if (!effects.length) return null;
  return (
    <View style={st.fxRow}>
      {effects.map((e) => (
        <View key={e} style={[st.fx, WARN.includes(e) && st.fxWarn]}>
          <Text style={[st.fxText, WARN.includes(e) && { color: C.roseDeep }]}>{t(`fx_${e}`)}</Text>
        </View>
      ))}
    </View>
  );
}

export function MedPicker({ meds, onChange, onSuggestTreatment }: { meds: Medication[]; onChange: (m: Medication[]) => void; onSuggestTreatment?: (m: Medication) => void }) {
  const { t, lang } = useT();
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const results = useMemo(() => searchMeds(q), [q]);
  const has = (info: MedInfo) => meds.some((x) => x.libId === info.id);

  const toggle = (info: MedInfo) => {
    if (has(info)) return onChange(meds.filter((x) => x.libId !== info.id));
    const med: Medication = { id: `${info.id}-${Date.now()}`, name: info.name, libId: info.id, kind: info.kind, startDate: iso(), watchMood: info.effects.includes('mood') || info.effects.includes('impulse') || info.kind === 'hormonal' };
    onChange([...meds, med]);
    if (info.effects.includes('stops') || info.effects.includes('may_stop')) onSuggestTreatment?.(med);
  };

  const addOwn = async () => {
    const name = q.trim();
    if (name.length < 2) return;
    setBusy(true);
    setMsg('');
    const r = await lookupMedicine(name, lang.english);
    setBusy(false);
    onChange([...meds.filter((x) => !(r.med.libId && x.libId === r.med.libId)), r.med]);
    setQ('');
    setMsg(r.from === 'unknown' ? t('med_unknown') : r.from === 'ai' ? t('med_ai') : '');
    const fx = effectsOf(r.med);
    if (fx.includes('stops') || fx.includes('may_stop')) onSuggestTreatment?.(r.med);
  };

  return (
    <View>
      {meds.length > 0 && (
        <View style={{ marginBottom: 14 }}>
          <Text style={st.h}>{t('med_yours')}</Text>
          {meds.map((md) => (
            <Animated.View key={md.id} entering={FadeIn} layout={LinearTransition} style={st.mine}>
              <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10 }}>
                <View style={{ flex: 1 }}>
                  <Text style={st.mineName}>{md.name}</Text>
                  {md.libId && <Tiny>{medById(md.libId)?.brands.join(' · ')}</Tiny>}
                </View>
                <Press onPress={() => onChange(meds.filter((x) => x.id !== md.id))} style={st.remove} accessibilityLabel={t('med_remove')}>
                  <Text style={st.removeText}>×</Text>
                </Press>
              </View>
              <EffectChips effects={effectsOf(md)} />
              <Press
                key={`mw-${md.watchMood ? 1 : 0}`}
                onPress={() => onChange(meds.map((x) => (x.id === md.id ? { ...x, watchMood: !x.watchMood } : x)))}
                style={[st.ago, { alignSelf: 'flex-start', marginTop: 8 }, md.watchMood && st.agoOn]}
                role="checkbox"
                selected={md.watchMood}
              >
                <Text style={[st.agoText, md.watchMood && { color: '#fff' }]}>
                  {md.watchMood ? '✓ ' : ''}
                  {t('mood_watch')}
                </Text>
              </Press>
              {md.aiSummary ? <P style={{ marginTop: 8, fontSize: 14 }}>{md.aiSummary}</P> : null}
              {md.aiSources?.length ? (
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 }}>
                  {md.aiSources.filter((u) => /^https:\/\//.test(u)).slice(0, 3).map((u) => (
                    <Press key={u} onPress={() => Linking.openURL(u)} haptic={false}>
                      <Tiny style={{ textDecorationLine: 'underline' }}>{u.replace(/^https?:\/\/(www\.)?/, '').split('/')[0]}</Tiny>
                    </Press>
                  ))}
                </View>
              ) : null}
              <Muted style={{ marginTop: 8, fontSize: 12.5 }}>
                {t('started_when')}: {fmtDate(lang.code, md.startDate, { day: 'numeric', month: 'short', year: 'numeric' })}
              </Muted>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 6 }}>
                {AGO.map((a) => {
                  const d = addDays(iso(), -a);
                  const on = md.startDate === d;
                  return (
                    <Press key={`${a}-${on ? 1 : 0}`} onPress={() => onChange(meds.map((x) => (x.id === md.id ? { ...x, startDate: d } : x)))} style={[st.ago, on && st.agoOn]} role="radio" selected={on}>
                      <Text style={[st.agoText, on && { color: '#fff' }]}>{a === 0 ? t('today') : t('days_ago', { n: a })}</Text>
                    </Press>
                  );
                })}
              </View>
            </Animated.View>
          ))}
        </View>
      )}

      <Input value={q} onChangeText={setQ} placeholder={t('med_search')} autoCorrect={false} />
      {msg ? <Tiny style={{ marginTop: 6 }}>{msg}</Tiny> : null}

      {q.trim().length >= 2 && (
        <Animated.View entering={FadeInDown} style={st.own}>
          <Muted>{results.length ? t('med_none_found') : t('med_own')}</Muted>
          {busy ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 8 }}>
              <ActivityIndicator color={C.rose} />
              <Muted>{t('med_adding')}</Muted>
            </View>
          ) : (
            <View style={{ marginTop: 8 }}>
              <Button small kind="soft" label={t('med_add', { name: q.trim() })} onPress={addOwn} />
            </View>
          )}
        </Animated.View>
      )}

      {(q.trim() ? [null] : MED_GROUPS).map((g) => {
        const list = g ? MEDS.filter((x) => x.group === g) : results;
        if (!list.length) return null;
        return (
          <View key={g ?? 'r'} style={{ marginTop: 14 }}>
            {g && <Text style={st.h}>{t(`mg_${g}`)}</Text>}
            {list.map((info) => {
              const on = has(info);
              return (
                <Press key={`${info.id}-${on ? 1 : 0}`} onPress={() => toggle(info)} style={[st.row, on && st.rowOn]} role="checkbox" selected={on} accessibilityLabel={info.name}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                    <View style={[st.box, on && { backgroundColor: C.rose, borderColor: C.rose }]}>{on && <Text style={{ color: '#fff', fontSize: 12 }}>✓</Text>}</View>
                    <View style={{ flex: 1 }}>
                      <Text style={st.rowName}>{info.name}</Text>
                      <Tiny numberOfLines={1}>{info.brands.join(' · ')}</Tiny>
                    </View>
                  </View>
                  <EffectChips effects={info.effects} />
                </Press>
              );
            })}
          </View>
        );
      })}
    </View>
  );
}

const st = StyleSheet.create({
  h: { fontFamily: F.sansBold, fontSize: 13, letterSpacing: 0.6, color: C.muted, textTransform: 'uppercase', marginBottom: 8 },
  row: { backgroundColor: 'rgba(255,255,255,0.92)', borderRadius: 16, padding: 12, marginBottom: 8, borderWidth: 1, borderColor: C.line },
  rowOn: { borderColor: C.rose, backgroundColor: C.blush },
  rowName: { fontFamily: F.sansMed, fontSize: 15, color: C.ink },
  box: { width: 22, height: 22, borderRadius: 7, borderWidth: 1.5, borderColor: C.pinkDeep, alignItems: 'center', justifyContent: 'center' },
  fxRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 5, marginTop: 8 },
  fx: { paddingVertical: 3, paddingHorizontal: 8, borderRadius: 999, backgroundColor: C.beige },
  fxWarn: { backgroundColor: '#F8E3E0' },
  fxText: { fontFamily: F.sansMed, fontSize: 11.5, color: C.brown },
  mine: { backgroundColor: '#fff', borderRadius: 18, padding: 14, marginBottom: 10, borderWidth: 1, borderColor: C.pink },
  mineName: { fontFamily: F.sansBold, fontSize: 15.5, color: C.ink },
  remove: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: C.blush },
  removeText: { fontSize: 18, color: C.roseDeep, lineHeight: 20 },
  ago: { paddingVertical: 5, paddingHorizontal: 10, borderRadius: 999, backgroundColor: '#fff', borderWidth: 1, borderColor: C.line },
  agoOn: { backgroundColor: C.rose, borderColor: C.rose },
  agoText: { fontFamily: F.sans, fontSize: 12, color: C.ink },
  own: { marginTop: 10, padding: 12, borderRadius: 16, backgroundColor: C.beige },
});
