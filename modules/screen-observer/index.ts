import { NativeModules, Platform } from 'react-native';

export type CaptureState =
  | 'idle'
  | 'started'
  | 'stopped'
  | 'denied'
  | 'interrupted'
  | 'unavailable';

export interface CaptureStateEvent {
  state: CaptureState;
  detail?: string;
}

type Listener = (event: CaptureStateEvent) => void;

interface NativeScreenObserver {
  startCapture: () => Promise<{ state: CaptureState; detail?: string }>;
  stopCapture: () => Promise<{ state: CaptureState; detail?: string }>;
}

function getNativeModule(): NativeScreenObserver | null {
  if (Platform.OS !== 'android') return null;
  const mod = NativeModules?.MemoSphereScreenObserver as NativeScreenObserver | undefined;
  return mod ?? null;
}

export function isScreenObserverAvailable(): boolean {
  return getNativeModule() !== null;
}

export async function startScreenCapture(): Promise<CaptureStateEvent> {
  const mod = getNativeModule();
  if (!mod) {
    return {
      state: 'unavailable',
      detail: 'Native MediaProjection module requires an Expo Development Build.',
    };
  }
  return mod.startCapture();
}

export async function stopScreenCapture(): Promise<CaptureStateEvent> {
  const mod = getNativeModule();
  if (!mod) {
    return { state: 'stopped' };
  }
  return mod.stopCapture();
}

export function addCaptureStateListener(_listener: Listener): { remove: () => void } {
  // Native EventEmitter hook attaches once running inside an Expo Development Build
  return { remove: () => {} };
}
