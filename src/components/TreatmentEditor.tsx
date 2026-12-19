// Edit "do you get periods?" and the period-stopping treatment at any time (Settings).
import { StyleSheet, Text, View } from 'react-native';
import type { CycleMode, Profile, Suppressing } from '../lib/types';
import { SUPPRESSING } from '../lib/types';
import { addDays, iso } from '../lib/dates';
import { useT } from '../i18n';
import { C, F } from '../theme';
import { Muted, Press } from './ui';

export function TreatmentEditor({ profile, onChange }: { profile: Profile; onChange: (p: Profile) => void }) {
  const { t } = useT();
  const mode: CycleMode = profile.cycleMode ?? 'cycle';
  const tx = profile.treatment ?? { kind: 'dienogest' as Suppressing, startDate: addDays(iso(), -30) };
  const set = (p: Partial<Profile>) => onChange({ ...profile, ...p });
  return (
    <View style={{ gap: 8 }}>
      {(['cycle', 'suppressed', 'irregular'] as const).map((m) => (
        <Press key={`${m}-${mode === m ? 1 : 0}`} onPress={() => set({ cycleMode: m, treatment: m === 'suppressed' ? tx : null })} style={[st.opt, mode === m && st.optOn]} role="radio" selected={mode === m}>
          <Text style={[st.optText, mode === m && { color: C.roseDeep }]}>{t(m === 'cycle' ? 'tx_cycle' : m === 'suppressed' ? 'tx_suppressed' : 'tx_irregular')}</Text>
        </Press>
      ))}
      {mode === 'suppressed' && (
        <View style={{ marginTop: 6 }}>
          <Muted>{t('tx_which')}</Muted>
          <View style={st.wrap}>
            {SUPPRESSING.map((k) => (
              <Press key={`${k}-${tx.kind === k ? 1 : 0}`} onPress={() => set({ treatment: { ...tx, kind: k } })} style={[st.chip, tx.kind === k && st.chipOn]} role="radio" selected={tx.kind === k}>
                <Text style={[st.chipText, tx.kind === k && { color: '#fff' }]}>{t(`tx_k_${k}`)}</Text>
              </Press>
            ))}
          </View>
          <Muted style={{ marginTop: 10 }}>{t('tx_started')}</Muted>
          <View style={st.wrap}>
            {[7, 30, 60, 90, 180, 365].map((a) => {
              const d = addDays(iso(), -a);
              const on = tx.startDate === d;
              return (
                <Press key={`${a}-${on ? 1 : 0}`} onPress={() => set({ treatment: { ...tx, startDate: d } })} style={[st.chip, on && st.chipOn]} role="radio" selected={on}>
                  <Text style={[st.chipText, on && { color: '#fff' }]}>{t('days_ago', { n: a })}</Text>
                </Press>
              );
            })}
          </View>
        </View>
      )}
    </View>
  );
}

const st = StyleSheet.create({
  opt: { backgroundColor: 'rgba(255,255,255,0.9)', borderRadius: 16, padding: 13, borderWidth: 1, borderColor: C.line },
  optOn: { borderColor: C.rose, backgroundColor: C.blush },
  optText: { fontFamily: F.sansMed, fontSize: 15, color: C.ink },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 },
  chip: { paddingVertical: 7, paddingHorizontal: 12, borderRadius: 999, backgroundColor: '#fff', borderWidth: 1, borderColor: C.line },
  chipOn: { backgroundColor: C.rose, borderColor: C.rose },
  chipText: { fontFamily: F.sans, fontSize: 13, color: C.ink },
});
