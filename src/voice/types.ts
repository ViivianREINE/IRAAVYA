export type VoiceStatus = 'idle' | 'connecting' | 'live' | 'ended';

export type VoiceEvent =
  | { type: 'ready' }
  | { type: 'status'; status: Exclude<VoiceStatus, 'idle'> }
  | { type: 'speaking'; on: boolean }
  | { type: 'volume'; v: number }
  | { type: 'transcript'; role: 'user' | 'assistant'; text: string; final: boolean }
  | { type: 'muted'; on: boolean }
  | { type: 'tool'; id: string; name: string; args: Record<string, unknown> }
  | { type: 'error'; message: string };

export interface StartConfig {
  publicKey: string;
  assistantId: string;
  overrides?: Record<string, unknown>;
}

export interface VoiceHandle {
  start(cfg: StartConfig): Promise<'ok' | 'mic-denied'>;
  stop(): void;
  mute(on: boolean): void;
  note(text: string): void;
}

export interface VoiceAgentProps {
  onEvent: (e: VoiceEvent) => void;
}
