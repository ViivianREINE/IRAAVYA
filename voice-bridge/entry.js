// IRAAVYA voice bridge. Runs the official Vapi Web SDK inside a WebView (Android / iOS) or an iframe (web).
// The app sends commands by calling window.__iraa.*; the bridge sends events back as JSON messages.
import Vapi from '@vapi-ai/web';

let vapi = null;
let key = '';

function post(msg) {
  const s = JSON.stringify({ __iraa: true, ...msg });
  if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(s);
  else if (window.parent && window.parent !== window) window.parent.postMessage(s, '*');
}

function errText(e) {
  if (!e) return 'unknown';
  if (typeof e === 'string') return e;
  const m = e.error?.message || e.errorMsg || e.message || e.error?.msg || e.error;
  if (typeof m === 'string') return m;
  try {
    return JSON.stringify(m || e).slice(0, 300);
  } catch {
    return 'unknown';
  }
}

function wire(v) {
  v.on('call-start', () => post({ type: 'status', status: 'live' }));
  v.on('call-end', () => post({ type: 'status', status: 'ended' }));
  v.on('speech-start', () => post({ type: 'speaking', on: true }));
  v.on('speech-end', () => post({ type: 'speaking', on: false }));
  v.on('volume-level', (n) => post({ type: 'volume', v: n }));
  v.on('message', (m) => {
    if (!m) return;
    if (m.type === 'transcript') post({ type: 'transcript', role: m.role, text: m.transcript || '', final: m.transcriptType === 'final' });
    if (m.type === 'tool-calls') {
      const list = m.toolCallList || m.toolCalls || [];
      for (const c of list) {
        let args = c.function?.arguments ?? {};
        if (typeof args === 'string') {
          try {
            args = JSON.parse(args);
          } catch {
            args = {};
          }
        }
        post({ type: 'tool', id: c.id || '', name: c.function?.name || '', args });
      }
    }
  });
  v.on('error', (e) => post({ type: 'error', message: errText(e) }));
}

window.__iraa = {
  async start(cfg) {
    try {
      if (!vapi || key !== cfg.publicKey) {
        key = cfg.publicKey;
        vapi = new Vapi(cfg.publicKey);
        wire(vapi);
      }
      post({ type: 'status', status: 'connecting' });
      const call = await vapi.start(cfg.assistantId, cfg.overrides || undefined);
      if (!call) {
        post({ type: 'error', message: 'Call could not start' });
        post({ type: 'status', status: 'ended' });
      }
    } catch (e) {
      post({ type: 'error', message: errText(e) });
      post({ type: 'status', status: 'ended' });
    }
  },
  async stop() {
    try {
      if (vapi) await vapi.stop();
    } catch (e) {
      /* ignore */
    }
    post({ type: 'status', status: 'ended' });
  },
  note(text) {
    // Give the assistant context mid-call (for example "saved pain 7 for today") without making it speak twice.
    try {
      if (vapi) vapi.send({ type: 'add-message', message: { role: 'system', content: String(text) }, triggerResponseEnabled: false });
    } catch (e) {
      post({ type: 'error', message: errText(e) });
    }
  },
  mute(on) {
    try {
      if (vapi) vapi.setMuted(!!on);
      post({ type: 'muted', on: !!on });
    } catch (e) {
      post({ type: 'error', message: errText(e) });
    }
  },
};

post({ type: 'ready' });
