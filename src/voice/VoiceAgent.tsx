// Android / iOS: runs the Vapi Web SDK inside an invisible WebView (works in Expo Go, dev builds and store builds).
import React, { forwardRef, useImperativeHandle, useRef } from 'react';
import { PermissionsAndroid, Platform, View } from 'react-native';
import { WebView as RNWebView, type WebViewMessageEvent } from 'react-native-webview';

// react-native-webview's class typings don't resolve cleanly with React 19 types; use it as a plain component.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const WebView = RNWebView as unknown as React.ComponentType<any>;
type WV = { injectJavaScript(js: string): void };
import { BRIDGE_HTML } from './bridgeHtml.generated';
import type { StartConfig, VoiceAgentProps, VoiceEvent, VoiceHandle } from './types';

export const VoiceAgent = forwardRef<VoiceHandle, VoiceAgentProps>(function VoiceAgent({ onEvent }, ref) {
  const wv = useRef<WV>(null);
  const ready = useRef(false);
  const queue = useRef<string[]>([]);
  const cb = useRef(onEvent);
  cb.current = onEvent;

  const run = (js: string) => {
    if (ready.current) wv.current?.injectJavaScript(`${js};true;`);
    else queue.current.push(js);
  };

  useImperativeHandle(ref, () => ({
    async start(cfg: StartConfig) {
      if (Platform.OS === 'android') {
        const r = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.RECORD_AUDIO);
        if (r !== PermissionsAndroid.RESULTS.GRANTED) return 'mic-denied';
      }
      run(`window.__iraa.start(${JSON.stringify(cfg)})`);
      return 'ok';
    },
    stop() {
      run('window.__iraa.stop()');
    },
    mute(on: boolean) {
      run(`window.__iraa.mute(${on ? 'true' : 'false'})`);
    },
    note(text: string) {
      run(`window.__iraa.note(${JSON.stringify(text)})`);
    },
  }));

  const onMessage = (e: WebViewMessageEvent) => {
    let m: (VoiceEvent & { __iraa?: boolean }) | null = null;
    try {
      m = JSON.parse(e.nativeEvent.data);
    } catch {
      return;
    }
    if (!m || !m.__iraa) return;
    if (m.type === 'ready') {
      ready.current = true;
      const q = queue.current.splice(0);
      q.forEach((js) => wv.current?.injectJavaScript(`${js};true;`));
    }
    cb.current(m);
  };

  return (
    <View pointerEvents="none" style={{ position: 'absolute', width: 2, height: 2, opacity: 0, overflow: 'hidden', left: 0, top: 0 }}>
      <WebView
        ref={wv}
        source={{ html: BRIDGE_HTML, baseUrl: 'https://iraavya.app/' }}
        originWhitelist={['*']}
        javaScriptEnabled
        domStorageEnabled
        mediaPlaybackRequiresUserAction={false}
        allowsInlineMediaPlayback
        mediaCapturePermissionGrantType="grant"
        onMessage={onMessage}
        // The bridge page never navigates; block any other page from loading inside the hidden WebView.
        onShouldStartLoadWithRequest={(r: { url: string }) => r.url === 'about:blank' || r.url.startsWith('https://iraavya.app/') || r.url.startsWith('data:')}
        setSupportMultipleWindows={false}
        style={{ width: 2, height: 2, backgroundColor: 'transparent' }}
      />
    </View>
  );
});
