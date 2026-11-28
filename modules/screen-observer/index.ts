import { Platform } from 'react-native';
import { requireOptionalNativeModule } from 'expo-modules-core';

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

export interface CapturedFrameEvent {
  base64: string;
  mimeType: string;
}

interface ExpoScreenObserverModule {
  startCapture: () => Promise<{ state: CaptureState; detail?: string }>;
  stopCapture: () => Promise<{ state: CaptureState; detail?: string }>;
  addListener?: (eventName: string, listener: (event: unknown) => void) => { remove: () => void };
}

function getNativeModule(): ExpoScreenObserverModule | null {
  if (Platform.OS !== 'android') return null;
  try {
    return requireOptionalNativeModule<ExpoScreenObserverModule>('MemoSphereScreenObserver');
  } catch {
    return null;
  }
}

export function isScreenObserverAvailable(): boolean {
  return getNativeModule() !== null;
}

export async function startScreenCapture(): Promise<CaptureStateEvent> {
  const mod = getNativeModule();
  if (!mod) {
    return {
      state: 'unavailable',
      detail: 'Native MediaProjection module not linked in this build.',
    };
  }
  return mod.startCapture();
}

export async function stopScreenCapture(): Promise<CaptureStateEvent> {
  const mod = getNativeModule();
  if (!mod) return { state: 'stopped' };
  return mod.stopCapture();
}

export function addCaptureStateListener(
  listener: (event: CaptureStateEvent) => void
): { remove: () => void } {
  const mod = getNativeModule();
  if (!mod || typeof mod.addListener !== 'function') return { remove: () => {} };
  return mod.addListener('onCaptureStateChange', (evt) => listener(evt as CaptureStateEvent));
}

export function addFrameCapturedListener(
  listener: (event: CapturedFrameEvent) => void
): { remove: () => void } {
  const mod = getNativeModule();
  if (!mod || typeof mod.addListener !== 'function') return { remove: () => {} };
  return mod.addListener('onFrameCaptured', (evt) => listener(evt as CapturedFrameEvent));
}
