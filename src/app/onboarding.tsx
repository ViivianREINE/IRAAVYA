import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { router } from 'expo-router';
import Animated, { FadeIn, FadeInDown, FadeInRight, FadeOutLeft } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Condition, CycleMode, Medication, Profile, Suppressing } from '../lib/types';
import { SUPPRESSING } from '../lib/types';
import { emptyLog } from '../lib/types';
import { medForTreatment, treatmentKindFor } from '../lib/meds';
import { MedPicker } from '../components/MedPicker';
import { LangButton } from '../components/LangButton';
import { addDays, iso, uid } from '../lib/dates';
import { useApp } from '../state';
import { LANGS, useT, fmtDate } from '../i18n';
import { C, F, shadow } from '../theme';
import { Button, Chips, H1, H2, Input, Muted, P, Page, Press, Stepper, Tiny } from '../components/ui';
import { HeroWoman, Branch } from '../components/Art';

const CONDS: Condition[] = ['endo', 'adeno', 'pcos', 'pcod', 'suspected', 'unsure'];
const MED_AGO = [0, 7, 14, 30, 60, 90];

export default function Onboarding() {
  const { t, lang } = useT();
  const { settings, setSettings, update, loadDemo } = useApp();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const langW = width >= 700 ? '32%' : '48%';
  const [step, setStep] = useState(0);
  const [name, setName] = useState('');
  const [conditions, setConditions] = useState<Condition[]>([]);
  const [cycle, setCycle] = useState(28);
  const [plen, setPlen] = useState(5);
  const [ago, setAgo] = useState<number | null>(null);
  const [meds, setMeds] = useState<Medication[]>([]);
  const [consent, setConsent] = useState(false);
  const [cmode, setCmode] = useState<CycleMode>('cycle');
  const [txKind, setTxKind] = useState<Suppressing>('dienogest');
  const [txAgo, setTxAgo] = useState(30);
  const [suggest, setSuggest] = useState<Medication | null>(null);

  const finish = () => {
    const suppressed = cmode === 'suppressed';
    const txStart = addDays(iso(), -txAgo);
    let allMeds = meds;
    // The treatment chosen in treatment mode is added to the medicine list so the mood watch includes it.
    const m = suppressed ? medForTreatment(txKind, txStart) : null;
    if (m && !meds.some((x) => (m.libId && x.libId === m.libId) || x.name === m.name)) allMeds = [...meds, m];
    const profile: Profile = {
      name: name.trim(),
      conditions,
      usualCycleDays: cycle,
      usualPeriodDays: plen,
      meds: allMeds,
      onboardedAt: new Date().toISOString(),
      cycleMode: cmode,
      treatment: suppressed ? { kind: txKind, startDate: txStart } : null,
    };
    const logs = [];
    if (ago !== null && !suppressed) {
      const start = addDays(iso(), -ago);
      for (let i = 0; i < plen; i++) {
        const d = addDays(start, i);
        if (d > iso()) break;
        logs.push({ ...emptyLog(d), bleeding: 'period' as const });
      }
    }
    update({ profile, logs, relief: [], checks: [] });
    router.replace('/');
  };

  const body = [
    // 0 welcome
    <View key="w" style={{ alignItems: 'center' }}>
      <Animated.View entering={FadeIn.duration(900)}>
        <HeroWoman width={250} />
      </Animated.View>
      <Animated.Text entering={FadeInDown.delay(200).duration(700)} style={s.brand}>
        IRAAVYA
      </Animated.Text>
      <Animated.Text entering={FadeInDown.delay(350).duration(700)} style={s.tag}>
        {t('tagline')}
      </Animated.Text>
      <Animated.Text entering={FadeInDown.delay(450).duration(700)} style={s.intro}>
        {t('intro_line')}
      </Animated.Text>
      <View style={{ alignSelf: 'stretch', marginTop: 14 }}>
        {(['f1', 'f2', 'f3', 'f4', 'f5'] as const).map((k, i) => (
          <Animated.View key={k} entering={FadeInRight.delay(600 + i * 120).springify().damping(16)} style={s.feature}>
            <View style={s.featureDot} />
            <P style={{ flex: 1 }}>{t(k)}</P>
          </Animated.View>
        ))}
      </View>
    </View>,
    // 1 language
    <View key="l">
      <H1>{t('lang_title')}</H1>
      <Muted style={{ marginBottom: 14 }}>{t('lang_sub')}</Muted>
      <View style={s.langGrid}>
        {LANGS.map((l, i) => {
          const on = settings.lang === l.code;
          return (
            <Animated.View key={l.code} entering={FadeInDown.delay(i * 35).duration(420)} style={{ width: langW }}>
              <Press onPress={() => setSettings({ lang: l.code })} style={[s.langCard, on && s.langOn]} role="radio" selected={on} accessibilityLabel={l.english}>
                <Text style={[s.langNative, on && { color: '#fff' }]}>{l.native}</Text>
                <Text style={[s.langEn, on && { color: '#FBEDEA' }]}>{l.english}</Text>
              </Press>
            </Animated.View>
          );
        })}
      </View>
    </View>,
    // 2 name & conditions
    <View key="n">
      <H1>{t('name_q')}</H1>
      <Input value={name} onChangeText={setName} placeholder={t('name_hint')} autoComplete="given-name" style={{ marginTop: 14 }} />
      <H2 style={{ marginTop: 30 }}>{t('track_q')}</H2>
      <Muted style={{ marginBottom: 12 }}>{t('track_hint')}</Muted>
      <Chips options={CONDS} value={conditions} onChange={setConditions} label={(c) => t(`c_${c}`)} />
    </View>,
    // 3 cycle / treatment
    <View key="c">
      <H1>{t('tx_q')}</H1>
      <Muted style={{ marginBottom: 12 }}>{t('tx_sub')}</Muted>
      <View style={{ gap: 8 }}>
        {(['cycle', 'suppressed', 'irregular'] as const).map((m) => (
          <Press key={m} onPress={() => setCmode(m)} style={[s.med, cmode === m && s.medOn]} role="radio" selected={cmode === m}>
            <Text style={[s.medName, cmode === m && { color: C.roseDeep }]}>{t(m === 'cycle' ? 'tx_cycle' : m === 'suppressed' ? 'tx_suppressed' : 'tx_irregular')}</Text>
          </Press>
        ))}
      </View>
      {cmode === 'suppressed' ? (
        <Animated.View entering={FadeIn}>
          <H2 style={{ marginTop: 24 }}>{t('tx_which')}</H2>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
            {SUPPRESSING.map((k) => (
              <Press key={k} onPress={() => setTxKind(k)} style={[s.agoChip, txKind === k && s.dayOn]} role="radio" selected={txKind === k}>
                <Text style={[s.agoText, txKind === k && { color: '#fff' }]}>{t(`tx_k_${k}`)}</Text>
              </Press>
            ))}
          </View>
          <H2 style={{ marginTop: 22 }}>{t('tx_started')}</H2>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
            {[7, 30, 60, 90, 180, 365].map((a) => (
              <Press key={a} onPress={() => setTxAgo(a)} style={[s.agoChip, txAgo === a && s.dayOn]} role="radio" selected={txAgo === a}>
                <Text style={[s.agoText, txAgo === a && { color: '#fff' }]}>{t('days_ago', { n: a })}</Text>
              </Press>
            ))}
          </View>
          <View style={s.note}>
            <P>{t('tx_no_predict')}</P>
            <Muted style={{ marginTop: 6 }}>{t('tx_note')}</Muted>
          </View>
        </Animated.View>
      ) : (
        <Animated.View entering={FadeIn}>
          <H2 style={{ marginTop: 24 }}>{t('cycle_title')}</H2>
          <Muted style={{ marginBottom: 10 }}>{t('cycle_hint')}</Muted>
          <View style={s.panel}>
            <Stepper label={`${t('cycle_len')}: ${cycle}`} value={cycle} onChange={(v) => setCycle(Math.min(90, Math.max(18, v)))} />
            <Stepper label={`${t('period_len')}: ${plen}`} value={plen} onChange={(v) => setPlen(Math.min(14, Math.max(1, v)))} />
          </View>
          {(cycle > 35 || cmode === 'irregular') && (
            <Animated.View entering={FadeIn} style={s.note}>
              <P>{cmode === 'irregular' ? t('irr_note') : t('long_cycle_note')}</P>
            </Animated.View>
          )}
          <H2 style={{ marginTop: 24 }}>{t('last_start')}</H2>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingVertical: 12 }}>
            {Array.from({ length: 60 }, (_, i) => i).map((i) => {
              const d = addDays(iso(), -i);
              const on = ago === i;
              return (
                <Press key={i} onPress={() => setAgo(i)} style={[s.dayChip, on && s.dayOn]} role="radio" selected={on}>
                  <Text style={[s.dayTop, on && { color: '#fff' }]}>{fmtDate(lang.code, d, { weekday: 'short' })}</Text>
                  <Text style={[s.dayNum, on && { color: '#fff' }]}>{fmtDate(lang.code, d, { day: 'numeric' })}</Text>
                  <Text style={[s.dayTop, on && { color: '#fff' }]}>{fmtDate(lang.code, d, { month: 'short' })}</Text>
                </Press>
              );
            })}
          </ScrollView>
          <Press onPress={() => setAgo(null)} role="radio" selected={ago === null}>
            <Muted style={{ textDecorationLine: ago === null ? 'none' : 'underline', color: ago === null ? C.roseDeep : C.muted }}>{t('not_sure')}</Muted>
          </Press>
        </Animated.View>
      )}
    </View>,
    // 4 meds
    <View key="m">
      <H1>{t('meds_title')}</H1>
      <Muted style={{ marginBottom: 14 }}>{t('meds_hint')}</Muted>
      {suggest && cmode !== 'suppressed' && (
        <Animated.View entering={FadeInDown} style={[s.note, { marginBottom: 12 }]}>
          <P>{t('med_switch_q', { name: suggest.name })}</P>
          <View style={{ marginTop: 10 }}>
            <Button
              small
              label={t('med_switch')}
              onPress={() => {
                setCmode('suppressed');
                setTxKind(treatmentKindFor(suggest));
                setSuggest(null);
              }}
            />
          </View>
        </Animated.View>
      )}
      <MedPicker meds={meds} onChange={setMeds} onSuggestTreatment={(md) => setSuggest(md)} />
    </View>,
    // 5 consent
    <View key="k">
      <View style={{ alignItems: 'center', marginBottom: 10 }}>
        <Branch width={180} />
      </View>
      <H1>{t('consent_title')}</H1>
      {(['consent1', 'consent2', 'consent3'] as const).map((k, i) => (
        <Animated.View key={k} entering={FadeInDown.delay(i * 140)} style={s.panel}>
          <P>{t(k)}</P>
        </Animated.View>
      ))}
      <Press onPress={() => setConsent(!consent)} style={s.check} role="checkbox" selected={consent} accessibilityLabel={t('understand')}>
        <View style={[s.box, consent && { backgroundColor: C.rose, borderColor: C.rose }]}>{consent && <Text style={{ color: '#fff', fontSize: 14 }}>✓</Text>}</View>
        <P>{t('understand')}</P>
      </Press>
    </View>,
  ];

  return (
    <Page>
      <View style={s.topRow}>
        <View style={{ flex: 1 }} />
        <LangButton />
      </View>
      {step > 0 && (
        <View style={s.progress}>
          {[1, 2, 3, 4, 5].map((i) => (
            <View key={i} style={[s.progBar, i <= step && { backgroundColor: C.rose }]} />
          ))}
        </View>
      )}
      <ScrollView contentContainerStyle={{ padding: 22, paddingBottom: 30 }} keyboardShouldPersistTaps="handled">
        <Animated.View key={step} entering={FadeInRight.duration(420)} exiting={FadeOutLeft.duration(200)}>
          {body[step]}
        </Animated.View>
      </ScrollView>
      <View style={[s.nav, { paddingBottom: insets.bottom + 14 }]}>
        {step === 0 ? (
          <View style={{ flex: 1, gap: 10 }}>
            <Button wide label={t('begin')} onPress={() => setStep(1)} />
            <Button
              wide
              kind="ghost"
              label={t('sample')}
              onPress={() => {
                loadDemo();
                router.replace('/');
              }}
            />
          </View>
        ) : (
          <>
            <Button kind="ghost" label={t('back')} onPress={() => setStep(step - 1)} />
            {step < 5 ? <Button label={step === 4 && !meds.length ? t('skip') : t('next')} onPress={() => setStep(step + 1)} /> : <Button label={t('open_app')} disabled={!consent} onPress={finish} />}
          </>
        )}
      </View>
      {step === 0 && <Tiny style={{ textAlign: 'center', marginBottom: insets.bottom + 6 }}>{t('about')}</Tiny>}
    </Page>
  );
}

const s = StyleSheet.create({
  brand: { fontFamily: F.serifMed, fontSize: 38, letterSpacing: 8, color: C.roseDeep, marginTop: 6 },
  tag: { fontFamily: F.serifItalic, fontSize: 17, color: C.brown, textAlign: 'center', marginTop: 4 },
  intro: { fontFamily: F.sans, fontSize: 14.5, color: C.muted, textAlign: 'center', marginTop: 8, paddingHorizontal: 10, lineHeight: 21 },
  feature: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 7 },
  featureDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: C.pinkDeep },
  nav: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 22, paddingTop: 10, gap: 10 },
  topRow: { flexDirection: 'row', paddingHorizontal: 22, paddingTop: 8 },
  progress: { flexDirection: 'row', gap: 6, paddingHorizontal: 22, paddingTop: 12 },
  progBar: { flex: 1, height: 4, borderRadius: 2, backgroundColor: C.line },
  langGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10 },
  langCard: { backgroundColor: 'rgba(255,255,255,0.9)', borderRadius: 20, padding: 14, borderWidth: 1, borderColor: C.line, minHeight: 74, justifyContent: 'center' },
  langOn: { backgroundColor: C.rose, borderColor: C.rose, ...shadow },
  langNative: { fontFamily: F.serifMed, fontSize: 19, color: C.ink },
  langEn: { fontFamily: F.sans, fontSize: 12, color: C.muted, marginTop: 2 },
  panel: { backgroundColor: 'rgba(255,255,255,0.88)', borderRadius: 22, padding: 16, marginTop: 10, borderWidth: 1, borderColor: C.line },
  note: { backgroundColor: C.beige, borderRadius: 18, padding: 14, marginTop: 12 },
  dayChip: { width: 58, paddingVertical: 10, borderRadius: 18, backgroundColor: '#fff', alignItems: 'center', borderWidth: 1, borderColor: C.line },
  dayOn: { backgroundColor: C.rose, borderColor: C.rose },
  dayTop: { fontFamily: F.sans, fontSize: 11, color: C.muted },
  dayNum: { fontFamily: F.serifMed, fontSize: 21, color: C.ink },
  med: { backgroundColor: 'rgba(255,255,255,0.9)', borderRadius: 18, padding: 14, marginBottom: 8, borderWidth: 1, borderColor: C.line },
  medOn: { borderColor: C.rose, backgroundColor: C.blush },
  medName: { fontFamily: F.sansMed, fontSize: 15, color: C.ink },
  agoChip: { paddingVertical: 7, paddingHorizontal: 12, borderRadius: 999, backgroundColor: '#fff', borderWidth: 1, borderColor: C.line },
  agoText: { fontFamily: F.sans, fontSize: 13, color: C.ink },
  check: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 18 },
  box: { width: 26, height: 26, borderRadius: 8, borderWidth: 1.5, borderColor: C.pinkDeep, alignItems: 'center', justifyContent: 'center' },
});
