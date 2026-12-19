import { useEffect, useState } from 'react';
import { Linking, View } from 'react-native';
import { useT } from '../i18n';
import { Button, Card, P } from './ui';

export const ANDROID_RELEASE_URL = 'https://github.com/ViivianREINE/IRAAVYA/releases/latest';
const HIDE_KEY = 'iraavya.getapp.hidden';

type Kind = 'android' | 'ios' | 'desktop' | null;

function detect(): Kind {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return null;
  const standalone =
    (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) ||
    (navigator as unknown as { standalone?: boolean }).standalone === true;
  if (standalone) return null;
  try {
    if (window.localStorage.getItem(HIDE_KEY) === '1') return null;
  } catch {
    // storage blocked: still show the card
  }
  const ua = navigator.userAgent || '';
  const iPadOS = /Macintosh/.test(ua) && (navigator.maxTouchPoints || 0) > 1;
  if (/iPhone|iPad|iPod/.test(ua) || iPadOS) return 'ios';
  if (/Android/.test(ua)) return 'android';
  return 'desktop';
}

export function GetAppCard() {
  const { t } = useT();
  const [kind, setKind] = useState<Kind>(null);
  useEffect(() => setKind(detect()), []);
  if (!kind) return null;

  const hide = () => {
    try {
      window.localStorage.setItem(HIDE_KEY, '1');
    } catch {
      // ignore
    }
    setKind(null);
  };

  return (
    <Card tone="beige" title={t('ga_title')} delay={200}>
      {kind !== 'android' ? <P>{t('ga_ios')}</P> : null}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 10 }}>
        {kind !== 'ios' ? (
          <Button small label={t('ga_android')} onPress={() => Linking.openURL(ANDROID_RELEASE_URL)} />
        ) : null}
        <Button small kind="ghost" label={t('ga_hide')} onPress={hide} />
      </View>
    </Card>
  );
}
