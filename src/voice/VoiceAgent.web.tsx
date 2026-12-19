// Web: runs the same Vapi bridge page in a hidden iframe (srcdoc keeps it same-origin with the app).
import { createElement, forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import { BRIDGE_HTML } from './bridgeHtml.generated';
import type { StartConfig, VoiceAgentProps, VoiceEvent, VoiceHandle } from './types';

type Bridge = { start(c: StartConfig): void; stop(): void; mute(on: boolean): void; note(t: string): void };

export const VoiceAgent = forwardRef<VoiceHandle, VoiceAgentProps>(function VoiceAgent({ onEvent }, ref) {
  const frame = useRef<HTMLIFrameElement | null>(null);
  const cb = useRef(onEvent);
  cb.current = onEvent;
  const ready = useRef(false);
  const queue = useRef<((b: Bridge) => void)[]>([]);

  const bridge = (): Bridge | null => ((frame.current?.contentWindow as unknown as { __iraa?: Bridge } | null)?.__iraa ?? null);
  const run = (fn: (b: Bridge) => void) => {
    const b = ready.current ? bridge() : null;
    if (b) fn(b);
    else queue.current.push(fn);
  };

  useEffect(() => {
    const onMsg = (e: MessageEvent) => {
      if (e.source !== frame.current?.contentWindow) return;
      let m: (VoiceEvent & { __iraa?: boolean }) | null = null;
      try {
        m = typeof e.data === 'string' ? JSON.parse(e.data) : e.data;
      } catch {
        return;
      }
      if (!m || !m.__iraa) return;
      if (m.type === 'ready') {
        ready.current = true;
        const b = bridge();
        if (b) queue.current.splice(0).forEach((fn) => fn(b));
      }
      cb.current(m);
    };
    window.addEventListener('message', onMsg);
    return () => window.removeEventListener('message', onMsg);
  }, []);

  useImperativeHandle(ref, () => ({
    async start(cfg: StartConfig) {
      try {
        // Ask for the microphone in the page itself so the browser prompt appears on a user gesture.
        const s = await navigator.mediaDevices.getUserMedia({ audio: true });
        s.getTracks().forEach((t) => t.stop());
      } catch {
        return 'mic-denied';
      }
      run((b) => b.start(cfg));
      return 'ok';
    },
    stop() {
      run((b) => b.stop());
    },
    mute(on: boolean) {
      run((b) => b.mute(on));
    },
    note(text: string) {
      run((b) => b.note(text));
    },
  }));

  return createElement('iframe', {
    ref: frame,
    srcDoc: BRIDGE_HTML,
    allow: 'microphone; autoplay',
    title: 'IRAAVYA voice',
    'aria-hidden': true,
    tabIndex: -1,
    style: { position: 'absolute', width: 1, height: 1, opacity: 0, border: 0, pointerEvents: 'none', left: 0, top: 0 },
  });
});
