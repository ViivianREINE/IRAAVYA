import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import Animated, { FadeIn, FadeInDown, ZoomIn } from 'react-native-reanimated';
import { useSpeechRecognitionEvent } from 'expo-speech-recognition';
import type { DayLog, FlowCounts, Symptom } from '../../lib/types';
import { EMOTIONS, PAIN_AREAS, PAIN_TYPES, SYMPTOMS, emptyLog } from '../../lib/types';
import { pbacDay } from '../../lib/cycle';
import { addDays, iso } from '../../lib/dates';
import { parseSpokenLog, startListening, stopListening } from '../../lib/voice';
import { useApp } from '../../state';
import { useT, fmtDate } from '../../i18n';
import { C, F } from '../../theme';
import { MicIcon } from '../../components/icons';
import { Button, Card, Chips, H1, Input, Muted, MoodPicker, PadIcon, PainScale, Page, Press, Pulse, Scroll, Segment, Stepper, TamponIcon, s as ui } from '../../components/ui';

export default function Log() {
  const { store, saveLog } = useApp();
  const { t, lang } = useT();
  const [date, setDate] = useState(iso());
  const [d, setD] = useState<DayLog>(store.logs.find((l) => l.date === date) ?? emptyLog(date));
  const [saved, setSaved] = useState(false);
  const [listening, setListening] = useState(false);
  const [heard, setHeard] = useState('');
  const [msg, setMsg] = useState('');

  useEffect(() => {
    setD(store.logs.find((l) => l.date === date) ?? emptyLog(date));
    setSaved(false);
  }, [date]); // eslint-disable-line react-hooks/exhaustive-deps

  useSpeechRecognitionEvent('result', (e) => {
    const text = e.results[0]?.transcript ?? '';
    setHeard(text);
    if (e.isFinal) applyVoice(text);
  });
  useSpeechRecognitionEvent('end', () => setListening(false));
  useSpeechRecognitionEvent('error', () => setListening(false));

  const applyVoice = (text: string) => {
    const v = parseSpokenLog(text);
    setD((x) => ({
      ...x,
      pain: v.pain ?? x.pain,
      bleeding: v.bleeding ?? x.bleeding,
      flow: v.heavy && x.flow.padSoaked === 0 ? { ...x.flow, padSoaked: 1 } : x.flow,
      painTypes: v.cramps && !x.painTypes.includes('cramping') ? [...x.painTypes, 'cramping'] : x.painTypes,
      symptoms: [...new Set([...x.symptoms, ...(v.symptoms as Symptom[])])],
      mood: v.mood ?? x.mood,
    }));
  };

  const mic = async () => {
    if (listening) {
      stopListening();
      setListening(false);
      return;
    }
    setHeard('');
    const r = await startListening(lang);
    if (r === 'ok') setListening(true);
    else setMsg(r === 'denied' ? t('mic_denied') : t('voice_unavailable'));
  };

  const conds = store.profile.conditions;
  const showEndo = !conds.length || conds.some((c) => ['endo', 'adeno', 'suspected', 'unsure'].includes(c));
  const showPcos = !conds.length || conds.some((c) => ['pcos', 'pcod', 'suspected', 'unsure'].includes(c));
  const groups = useMemo(() => {
    const g: { title: string; list: Symptom[] }[] = [{ title: t('grp_body'), list: [...SYMPTOMS.common] }];
    if (showEndo) g.push({ title: t('grp_endo'), list: [...SYMPTOMS.endo] });
    if (showPcos) g.push({ title: t('grp_pcos'), list: [...SYMPTOMS.pcos] });
    return g;
  }, [showEndo, showPcos, t]);

  const set = <K extends keyof DayLog>(k: K, v: DayLog[K]) => (setSaved(false), setD((x) => ({ ...x, [k]: v })));
  const setFlow = (k: keyof FlowCounts, v: number) => setD((x) => ({ ...x, flow: { ...x.flow, [k]: v } }));
  const score = pbacDay(d.flow);
  const meds = store.profile.meds.filter((m) => m.startDate <= date && (!m.endDate || m.endDate >= date));

  const submit = () => {
    saveLog({ ...d, date });
    setSaved(true);
    setTimeout(() => router.navigate('/'), 900);
  };

  return (
    <Page>
      <Scroll bottom={170}>
        <View style={ui.rowBetween}>
          <H1>{t('log_title')}</H1>
          <View style={st.dateNav}>
            <Press onPress={() => setDate(addDays(date, -1))} style={st.navBtn} accessibilityLabel="Previous day">
              <Text style={st.navArrow}>‹</Text>
            </Press>
            <Animated.Text key={date} entering={FadeIn} style={st.dateText}>
              {date === iso() ? t('today') : fmtDate(lang.code, date)}
            </Animated.Text>
            <Press onPress={() => setDate(addDays(date, 1))} disabled={date >= iso()} style={st.navBtn} accessibilityLabel="Next day">
              <Text style={st.navArrow}>›</Text>
            </Press>
          </View>
        </View>

        <Card tone="rose" delay={50}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
            <Press onPress={mic} style={st.mic} accessibilityLabel={t('voice_log')}>
              <Pulse size={56} color={C.pink} active={listening} />
              <View style={[st.micInner, listening && { backgroundColor: C.rose }]}>
                <MicIcon color={listening ? '#fff' : C.rose} />
              </View>
            </Press>
            <View style={{ flex: 1 }}>
              <Text style={st.micTitle}>{listening ? t('listening') : t('voice_log')}</Text>
              <Muted>{heard ? `${t('heard')}: “${heard}”` : t('voice_log_hint')}</Muted>
            </View>
          </View>
          {msg ? <Muted style={{ marginTop: 8, color: C.alert }}>{msg}</Muted> : null}
        </Card>

        <Card title={t('bleeding')} delay={100}>
          <Segment
            value={d.bleeding}
            onChange={(v) => set('bleeding', v)}
            options={[
              { v: 'none', label: t('b_none') },
              { v: 'spotting', label: t('b_spotting') },
              { v: 'period', label: t('b_period') },
            ]}
          />
          {d.bleeding === 'period' && (
            <Animated.View entering={FadeInDown.duration(400)}>
              <Muted style={{ marginTop: 12 }}>{t('pbac_hint')}</Muted>
              <Stepper label={t('pad_light')} icon={<PadIcon level={1} />} value={d.flow.padLight} onChange={(v) => setFlow('padLight', v)} />
              <Stepper label={t('pad_half')} icon={<PadIcon level={2} />} value={d.flow.padMedium} onChange={(v) => setFlow('padMedium', v)} />
              <Stepper label={t('pad_full')} icon={<PadIcon level={3} />} value={d.flow.padSoaked} onChange={(v) => setFlow('padSoaked', v)} />
              <Stepper label={t('tam_light')} icon={<TamponIcon level={1} />} value={d.flow.tamponLight} onChange={(v) => setFlow('tamponLight', v)} />
              <Stepper label={t('tam_half')} icon={<TamponIcon level={2} />} value={d.flow.tamponMedium} onChange={(v) => setFlow('tamponMedium', v)} />
              <Stepper label={t('tam_full')} icon={<TamponIcon level={3} />} value={d.flow.tamponSoaked} onChange={(v) => setFlow('tamponSoaked', v)} />
              <Stepper label={t('clot_small')} value={d.flow.clotSmall} onChange={(v) => setFlow('clotSmall', v)} />
              <Stepper label={t('clot_large')} value={d.flow.clotLarge} onChange={(v) => setFlow('clotLarge', v)} />
              <Stepper label={t('flooding')} value={d.flow.flooding} onChange={(v) => setFlow('flooding', v)} />
              <View style={[ui.rowBetween, { marginTop: 12 }]}>
                <Muted>{t('today_score')}</Muted>
                <Animated.Text key={score} entering={ZoomIn.springify()} style={st.score}>
                  {score}
                </Animated.Text>
              </View>
            </Animated.View>
          )}
        </Card>

        <Card title={t('pain')} delay={150}>
          <PainScale value={d.pain} onChange={(v) => set('pain', v)} label={t('worst_pain')} />
          {d.pain !== null && d.pain > 0 && (
            <Animated.View entering={FadeInDown}>
              <Text style={ui.label}>{t('pain_feel')}</Text>
              <Chips options={PAIN_TYPES} value={d.painTypes} onChange={(v) => set('painTypes', v)} label={(x) => t(`pt_${x}`)} />
              <Text style={ui.label}>{t('pain_where')}</Text>
              <Chips options={PAIN_AREAS} value={d.painAreas} onChange={(v) => set('painAreas', v)} label={(x) => t(`pa_${x}`)} />
              <Press onPress={() => set('missedActivity', !d.missedActivity)} style={st.check} role="checkbox" selected={d.missedActivity}>
                <View style={[st.box, d.missedActivity && { backgroundColor: C.rose, borderColor: C.rose }]}>{d.missedActivity && <Text style={{ color: '#fff' }}>✓</Text>}</View>
                <Text style={[ui.p, { flex: 1 }]}>{t('missed')}</Text>
              </Press>
            </Animated.View>
          )}
        </Card>

        <Card title={t('mood')} sub={t('mood_q')} tone="beige" delay={200}>
          <MoodPicker value={d.mood} onChange={(v) => set('mood', v)} />
          {d.mood !== null && (
            <Animated.View entering={FadeInDown}>
              <Text style={ui.label}>{t('emotions_q')}</Text>
              <Chips options={EMOTIONS} value={d.emotions} onChange={(v) => set('emotions', v)} label={(x) => t(`em_${x}`)} />
            </Animated.View>
          )}
          <Text style={ui.label}>{t('energy')}</Text>
          <Segment
            value={d.energy === null ? null : (String(d.energy) as '1' | '3' | '5')}
            onChange={(v) => set('energy', Number(v))}
            options={[
              { v: '1', label: t('e_drained') },
              { v: '3', label: t('e_okay') },
              { v: '5', label: t('e_good') },
            ]}
          />
          <Stepper label={`${t('sleep')}: ${d.sleepHours === null ? '–' : t('hours', { n: d.sleepHours })}`} value={d.sleepHours ?? 0} onChange={(v) => set('sleepHours', Math.min(14, v))} />
        </Card>

        <Card title={t('symptoms')} delay={250}>
          {groups.map((g) => (
            <View key={g.title}>
              <Text style={ui.label}>{g.title}</Text>
              <Chips options={g.list} value={d.symptoms.filter((x) => g.list.includes(x))} onChange={(v) => set('symptoms', [...d.symptoms.filter((x) => !g.list.includes(x)), ...v])} label={(x) => t(`s_${x}`)} />
            </View>
          ))}
        </Card>

        {meds.length > 0 && (
          <Card title={t('meds_taken')} delay={300}>
            <Chips options={meds.map((m) => m.id)} value={d.medsTaken} onChange={(v) => set('medsTaken', v)} label={(id) => meds.find((m) => m.id === id)?.name ?? id} />
          </Card>
        )}

        <Card title={t('note')} delay={350}>
          <Input value={d.note} onChangeText={(v) => set('note', v)} placeholder={t('note_hint')} multiline style={{ minHeight: 80, textAlignVertical: 'top' }} />
        </Card>
      </Scroll>
      <View style={st.saveBar}>
        <Button wide label={saved ? `${t('saved')} ✓` : t('save')} onPress={submit} />
      </View>
    </Page>
  );
}

const st = StyleSheet.create({
  dateNav: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.9)', borderRadius: 999, borderWidth: 1, borderColor: C.line, padding: 3 },
  navBtn: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  navArrow: { fontSize: 22, color: C.ink, lineHeight: 24 },
  dateText: { fontFamily: F.sansBold, fontSize: 13.5, color: C.ink, minWidth: 62, textAlign: 'center' },
  mic: { width: 56, height: 56, alignItems: 'center', justifyContent: 'center' },
  micInner: { width: 52, height: 52, borderRadius: 26, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: C.pink },
  micTitle: { fontFamily: F.sansBold, fontSize: 15, color: C.ink },
  score: { fontFamily: F.serifMed, fontSize: 30, color: C.rose },
  check: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 14 },
  box: { width: 24, height: 24, borderRadius: 7, borderWidth: 1.5, borderColor: C.pinkDeep, alignItems: 'center', justifyContent: 'center' },
  saveBar: { position: 'absolute', left: 20, right: 20, bottom: 104 },
});
