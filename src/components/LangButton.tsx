// A language switcher available from the top of the app, so any language (including English) is always one tap away.
import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, SlideInDown } from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../state';
import { LANGS, useT } from '../i18n';
import { C, F, shadow } from '../theme';
import { Press } from './ui';

export function LangButton({ compact }: { compact?: boolean }) {
  const [open, setOpen] = useState(false);
  const { settings, setSettings } = useApp();
  const { t, lang } = useT();
  const insets = useSafeAreaInsets();
  return (
    <>
      <Press onPress={() => setOpen(true)} style={[st.btn, compact && { paddingHorizontal: 10 }]} accessibilityLabel={`${t('lang_btn')}: ${lang.english}`}>
        <Svg width={18} height={18} viewBox="0 0 24 24">
          <Circle cx="12" cy="12" r="9" stroke={C.brown} strokeWidth={1.6} fill="none" />
          <Path d="M3 12h18M12 3c2.8 3 2.8 15 0 18M12 3c-2.8 3-2.8 15 0 18" stroke={C.brown} strokeWidth={1.4} fill="none" />
        </Svg>
        {!compact && <Text style={st.btnText}>{lang.code.startsWith('en') ? 'EN' : lang.native}</Text>}
      </Press>
      <Modal visible={open} transparent animationType="none" onRequestClose={() => setOpen(false)}>
        <Animated.View entering={FadeIn.duration(200)} style={st.backdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setOpen(false)} accessibilityLabel="Close" />
          <Animated.View entering={SlideInDown.springify().damping(18)} style={[st.sheet, shadow, { paddingBottom: insets.bottom + 18 }]}>
            <View style={st.grab} />
            <Text style={st.title}>{t('lang_btn')} · Language</Text>
            <ScrollView style={{ maxHeight: 460 }} contentContainerStyle={st.grid}>
              {LANGS.map((l) => {
                const on = settings.lang === l.code;
                return (
                  <Press
                    key={`${l.code}-${on ? 1 : 0}`}
                    onPress={() => {
                      setSettings({ lang: l.code });
                      setOpen(false);
                    }}
                    style={[st.item, on && st.itemOn]}
                    role="radio"
                    selected={on}
                    accessibilityLabel={l.english}
                  >
                    <Text style={[st.native, on && { color: '#fff' }]}>{l.native}</Text>
                    <Text style={[st.en, on && { color: '#FBEDEA' }]}>{l.english}</Text>
                  </Press>
                );
              })}
            </ScrollView>
          </Animated.View>
        </Animated.View>
      </Modal>
    </>
  );
}

const st = StyleSheet.create({
  btn: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 44, paddingHorizontal: 13, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.85)', borderWidth: 1, borderColor: C.line },
  btnText: { fontFamily: F.sansBold, fontSize: 13, color: C.brown },
  backdrop: { flex: 1, backgroundColor: 'rgba(74,53,48,0.28)', justifyContent: 'flex-end', alignItems: 'center' },
  sheet: { width: '100%', maxWidth: 640, backgroundColor: C.bg, borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingHorizontal: 18, paddingTop: 10 },
  grab: { alignSelf: 'center', width: 44, height: 5, borderRadius: 3, backgroundColor: C.line, marginBottom: 12 },
  title: { fontFamily: F.serifMed, fontSize: 20, color: C.ink, marginBottom: 10 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingBottom: 6 },
  item: { minWidth: 140, flexGrow: 1, flexBasis: '45%', backgroundColor: '#fff', borderRadius: 16, paddingVertical: 10, paddingHorizontal: 13, borderWidth: 1, borderColor: C.line },
  itemOn: { backgroundColor: C.rose, borderColor: C.rose },
  native: { fontFamily: F.serifMed, fontSize: 17, color: C.ink },
  en: { fontFamily: F.sans, fontSize: 12, color: C.muted, marginTop: 1 },
});
