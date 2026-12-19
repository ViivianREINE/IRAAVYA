import { useState } from 'react';
import { Share, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import Animated, { FadeInDown } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { useApp } from '../state';
import { useT, LANGS } from '../i18n';
import { shareReport } from '../lib/report';
import { setDailyReminder } from '../lib/notify';
import { treatmentKindFor } from '../lib/meds';
import { MedPicker } from '../components/MedPicker';
import { TreatmentEditor } from '../components/TreatmentEditor';
import { iso, uid } from '../lib/dates';
import { C, F, shadow } from '../theme';
import { Button, Card, Chips, H1, H3, Input, Muted, P, Page, Press, Scroll, Tiny, Toggle, TopBar, useConfirm } from '../components/ui';
import { Branch } from '../components/Art';

const MENU: { href: string; t: string; s: string; icon: string }[] = [
  { href: '/report', t: 'report', s: 'report_sub', icon: 'M7 3h7l5 5v13H7zM14 3v5h5M10 13h6M10 17h6' },
  { href: '/relief', t: 'relief_log', s: 'relief_log_sub', icon: 'M12 3c3 4 6 6.5 6 10.5A6 6 0 016 13.5C6 9.5 9 7 12 3z' },
  { href: '/calm', t: 'calm_btn', s: 'calm_btn_sub', icon: 'M12 4a8 8 0 100 16 8 8 0 000-16z' },
  { href: '/learn', t: 'learn', s: 'learn_sub', icon: 'M4 5h7a3 3 0 013 3v12a3 3 0 00-3-3H4zM20 5h-6' },
  { href: '/devices', t: 'dev_title', s: 'dev_sub', icon: 'M8 3h8l1 4H7zM8 21h8l1-4H7zM6 7h12v10H6z' },
  { href: '/settings', t: 'settings', s: 'settings_sub', icon: 'M12 9a3 3 0 100 6 3 3 0 000-6zM4 12h2M18 12h2M12 4v2M12 18v2' },
  { href: '/privacy', t: 'privacy', s: 'data_sub', icon: 'M12 3l7 3v6c0 4.5-3 8-7 9-4-1-7-4.5-7-9V6z' },
];

export function MoreScreen() {
  const { t } = useT();
  return (
    <Page>
      <TopBar title={t('more')} />
      <Scroll>
        {MENU.map((m, i) => (
          <Animated.View key={m.href} entering={FadeInDown.delay(i * 70).springify().damping(16)}>
            <Press onPress={() => router.push(m.href as never)} style={[st.row, shadow]}>
              <View style={st.icon}>
                <Svg width={22} height={22} viewBox="0 0 24 24">
                  <Path d={m.icon} stroke={C.rose} strokeWidth={1.7} fill="none" strokeLinecap="round" strokeLinejoin="round" />
                </Svg>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={st.t}>{t(m.t)}</Text>
                <Muted style={{ fontSize: 13 }}>{t(m.s)}</Muted>
              </View>
              <Text style={{ color: C.muted, fontSize: 22 }}>›</Text>
            </Press>
          </Animated.View>
        ))}
        <View style={{ alignItems: 'center', marginTop: 20, opacity: 0.8 }}>
          <Branch width={180} />
          <Tiny>IRAAVYA 1.0 · {t('about')}</Tiny>
        </View>
      </Scroll>
    </Page>
  );
}
export default MoreScreen;

export function ReportScreen() {
  const { t } = useT();
  const { store } = useApp();
  const [busy, setBusy] = useState(false);
  return (
    <Page>
      <TopBar title={t('report')} />
      <Scroll>
        <Card tone="rose" title={t('report')} sub={t('report_sub')}>
          <P>{t('report_note')}</P>
          <View style={{ marginTop: 14 }}>
            <Button
              wide
              label={busy ? '…' : t('report_btn')}
              disabled={busy}
              onPress={async () => {
                setBusy(true);
                try {
                  await shareReport(store);
                } finally {
                  setBusy(false);
                }
              }}
            />
          </View>
        </Card>
      </Scroll>
    </Page>
  );
}

export function LearnScreen() {
  const { t } = useT();
  const [open, setOpen] = useState<string | null>('endo');
  return (
    <Page>
      <TopBar title={t('learn')} />
      <Scroll>
        {['endo', 'adeno', 'pcos', 'bleed', 'mood', 'urgent'].map((k, i) => (
          <Animated.View key={k} entering={FadeInDown.delay(i * 70)}>
            <Press onPress={() => setOpen(open === k ? null : k)} style={[st.learn, k === 'urgent' && { backgroundColor: '#FFF4F2' }]} haptic={false}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <H3 style={{ flex: 1 }}>{t(`lt_${k}`)}</H3>
                <Text style={{ color: C.rose, fontSize: 20 }}>{open === k ? '–' : '+'}</Text>
              </View>
              {open === k && (
                <Animated.View entering={FadeInDown.duration(300)}>
                  <P style={{ marginTop: 8 }}>{t(`lb_${k}`)}</P>
                </Animated.View>
              )}
            </Press>
          </Animated.View>
        ))}
        <Tiny>ESHRE endometriosis guideline (2022) · International evidence-based PCOS guideline (2023) · Higham et al., BJOG 1990 · Dienogest and cabergoline prescribing information · Tele-MANAS, MoHFW India.</Tiny>
      </Scroll>
    </Page>
  );
}

export function SettingsScreen() {
  const { t } = useT();
  const { store, settings, setSettings, update, loadDemo, reset } = useApp();
  const { ask, node } = useConfirm();
  const p = store.profile;
  const setMeds = (meds: typeof p.meds) => update({ ...store, profile: { ...p, meds } });
  return (
    <Page>
      <TopBar title={t('settings')} />
      <Scroll>
        <Card title={t('language')} delay={0}>
          <View style={st.langWrap}>
            {LANGS.map((l) => (
              <Press key={l.code} onPress={() => setSettings({ lang: l.code })} style={[st.lang, settings.lang === l.code && st.langOn]} role="radio" selected={settings.lang === l.code}>
                <Text style={[st.langT, settings.lang === l.code && { color: '#fff' }]}>{l.native}</Text>
              </Press>
            ))}
          </View>
        </Card>
        <Card delay={60}>
          <Toggle value={settings.speakReplies} onChange={(v) => setSettings({ speakReplies: v })} label={t('voice_replies')} />
          <Toggle value={settings.shareWithCompanion} onChange={(v) => setSettings({ shareWithCompanion: v })} label={t('share_summary')} sub={t('share_sub')} />
          <Toggle
            value={settings.dailyReminder}
            onChange={async (v) => {
              const ok = await setDailyReminder(v, 'IRAAVYA', t('reminders_sub'));
              setSettings({ dailyReminder: v && ok });
            }}
            label={t('reminders')}
            sub={t('reminders_sub')}
          />
        </Card>
        <Card title={t('tx_settings')} delay={100}>
          <TreatmentEditor profile={p} onChange={(profile) => update({ ...store, profile })} />
        </Card>
        <Card title={t('medicines')} sub={t('medicines_sub')} delay={120}>
          <MedPicker
            meds={p.meds}
            onChange={setMeds}
            onSuggestTreatment={(md) =>
              p.cycleMode !== 'suppressed' &&
              ask(t('med_switch_q', { name: md.name }), t('med_switch'), () => update({ ...store, profile: { ...p, meds: [...p.meds.filter((x) => x.id !== md.id), md], cycleMode: 'suppressed', treatment: { kind: treatmentKindFor(md), startDate: md.startDate } } }))
            }
          />
        </Card>
        <Card title={t('data')} sub={t('data_sub')} delay={180}>
          <View style={{ gap: 10 }}>
            <Button kind="ghost" label={t('export')} onPress={() => Share.share({ title: 'IRAAVYA backup', message: JSON.stringify(store) }).catch(() => {})} />
            <Button kind="ghost" label={t('load_sample')} onPress={() => ask(t('sample_q'), t('load_sample'), () => (loadDemo(), router.replace('/')))} />
            <Button kind="danger" label={t('wipe')} onPress={() => ask(t('wipe_q'), t('wipe'), () => (reset(), router.replace('/onboarding')))} />
          </View>
        </Card>
        <Tiny style={{ textAlign: 'center' }}>{t('about')}</Tiny>
      </Scroll>
      {node}
    </Page>
  );
}

export function PrivacyScreen() {
  const { t } = useT();
  const items = [
    ['What IRAAVYA stores', 'Your cycle, bleeding, pain, relief, symptoms, mood, check-in answers, medicines, notes, name (optional) and settings. All of it is stored only on your phone, in the app\'s private storage.'],
    ['What leaves your phone', 'Nothing, unless you use Iraa while online. Then your chat messages, your chosen language and, only if you switch on "Share my recent summary", a short anonymous 14-day summary are sent over an encrypted connection to the IRAAVYA companion server, which passes them to an AI model (an open model hosted by Groq) to write a reply. They are not stored by IRAAVYA and are not used for advertising.'],
    ['Voice calls with Iraa', 'When you start a voice call, your voice is streamed over an encrypted connection to Vapi, which turns speech into text (Microsoft Azure Speech), asks an AI model (an open model hosted by Groq) for a reply and speaks it (ElevenLabs). Calls are not recorded by IRAAVYA. Your name, language and, only if you turn on sharing, a short 14-day summary are passed to the call. What you ask Iraa to log during a call is saved on your phone only.'],
    ['Medicines you add', 'If you add a medicine that is not in the built-in list, only its name and your language are sent to the IRAAVYA server, which asks an AI model with live web search to look it up. Nothing else about you is sent.'],
    ['Typing to Iraa and the mic in typing mode', 'When you tap the mic while typing, your phone\'s own speech service turns speech into text. Replies can be read aloud by your phone\'s voices.'],
    ['No ads, no selling, no tracking', 'IRAAVYA has no advertising, no analytics SDKs and does not sell or share your data.'],
    ['Your control', 'Export a backup or delete everything at any time in Settings. Uninstalling the app also deletes your data.'],
    ['Not medical advice', 'IRAAVYA and Iraa do not diagnose or treat. In an emergency call 112. For mental health support call Tele-MANAS 14416.'],
    ['Contact', 'Questions: write to the developer through the Play Store listing.'],
  ];
  return (
    <Page>
      <TopBar title={t('privacy')} />
      <Scroll>
        <H1>Privacy policy</H1>
        <Muted>Effective 1 January 2027</Muted>
        {items.map(([h, b], i) => (
          <Card key={h} title={h} delay={i * 60}>
            <P>{b}</P>
          </Card>
        ))}
      </Scroll>
    </Page>
  );
}

const st = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: 'rgba(255,255,255,0.94)', borderRadius: 22, padding: 16, marginVertical: 6, borderWidth: 1, borderColor: C.line },
  icon: { width: 44, height: 44, borderRadius: 22, backgroundColor: C.blush, alignItems: 'center', justifyContent: 'center' },
  t: { fontFamily: F.sansBold, fontSize: 15.5, color: C.ink },
  learn: { backgroundColor: 'rgba(255,255,255,0.94)', borderRadius: 22, padding: 16, marginVertical: 6, borderWidth: 1, borderColor: C.line },
  langWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 6 },
  lang: { paddingVertical: 8, paddingHorizontal: 13, borderRadius: 999, backgroundColor: '#fff', borderWidth: 1, borderColor: C.line },
  langOn: { backgroundColor: C.rose, borderColor: C.rose },
  langT: { fontFamily: F.sansMed, fontSize: 14, color: C.ink },
  medRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: C.line },
});
