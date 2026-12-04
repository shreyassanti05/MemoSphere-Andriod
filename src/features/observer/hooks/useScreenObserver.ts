import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { useQueryClient } from '@tanstack/react-query';
import {
  addCaptureStateListener,
  addFrameCapturedListener,
  isScreenObserverAvailable,
  setScreenCaptureInterval,
  startScreenCapture,
  stopScreenCapture,
} from '../../../../modules/screen-observer';
import { observerApi } from '../../../api/endpoints/observer.api';
import {
  CAPTURE_SPEED_CONFIG,
  CaptureSpeedMode,
  useObserverStore,
} from '../../../store/useObserverStore';
import { useAppModeStore } from '../../../store/useAppModeStore';
import { ApiError } from '../../../types/contracts';

export function useScreenObserver() {
  const queryClient = useQueryClient();
  const previewMode = useAppModeStore((s) => s.previewMode);
  const inFlightRef = useRef(false);

  const {
    isActive,
    permissionGranted,
    isAnalyzing,
    captureSpeed,
    error,
    lastMessage,
    lastDetectionId,
    setActive,
    setAnalyzing,
    setCaptureSpeed,
    setError,
    setLastResult,
  } = useObserverStore();

  const nativeAvailable = isScreenObserverAvailable();

  useEffect(() => {
    if (!nativeAvailable) return;

    const stateSub = addCaptureStateListener((evt) => {
      if (evt.state === 'started') {
        setActive(true, true);
      } else if (evt.state === 'stopped' || evt.state === 'interrupted') {
        setActive(false, false);
        setLastResult(evt.detail || 'Observation stopped.', null);
      } else if (evt.state === 'denied') {
        setActive(false, false);
        setError('Screen capture permission was denied.');
      }
    });

    const frameSub = addFrameCapturedListener(async (frame) => {
      // NEVER analyze MemoSphere itself while MemoSphere is in the foreground
      if (AppState.currentState === 'active') {
        return;
      }
      if (inFlightRef.current || useAppModeStore.getState().previewMode) return;
      inFlightRef.current = true;
      setAnalyzing(true);
      try {
        const res = await observerApi.analyzeCapture({
          image_base64: frame.base64,
          mime_type: frame.mimeType || 'image/jpeg',
          source_hint: 'screen',
        });
        setLastResult(res.message, res.detection?.id ?? null);
        if (res.found) {
          queryClient.invalidateQueries({ queryKey: ['approvals'] });
          queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] });
        }
      } catch (err) {
        const apiErr = err as ApiError;
        setError(apiErr?.message || 'Live frame analysis failed.');
      } finally {
        inFlightRef.current = false;
        setAnalyzing(false);
      }
    });

    return () => {
      stateSub.remove();
      frameSub.remove();
    };
  }, [nativeAvailable, queryClient, setActive, setAnalyzing, setError, setLastResult]);

  const changeCaptureSpeed = async (mode: CaptureSpeedMode) => {
    setCaptureSpeed(mode);
    const ms = CAPTURE_SPEED_CONFIG[mode].intervalMs;
    await setScreenCaptureInterval(ms);
  };

  const startObservation = async () => {
    setError(null);
    await setScreenCaptureInterval(CAPTURE_SPEED_CONFIG[captureSpeed].intervalMs);
    const res = await startScreenCapture();
    if (res.state === 'started') {
      setActive(true, true);
      setLastResult(
        `Live capture active (${CAPTURE_SPEED_CONFIG[captureSpeed].label}) — switch to Gmail, WhatsApp, or Call Logs.`,
        null
      );
    } else if (res.state === 'denied') {
      setActive(false, false);
      setError('Screen capture permission was denied.');
    } else {
      setActive(false, false);
      setError(
        res.detail ||
          'Install your MemoSphere Development APK for live capture, or tap Analyze Frame below.'
      );
    }
  };

  const stopObservation = async () => {
    setError(null);
    await stopScreenCapture();
    setActive(false, false);
    setLastResult('Observation stopped cleanly.', null);
  };

  const analyzeScreenshot = async () => {
    if (isAnalyzing) return;
    setError(null);

    if (previewMode) {
      setError('Exit Preview Mode first to send captures to your FastAPI backend.');
      return;
    }

    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      setError('Gallery permission is needed to select a screenshot for analysis.');
      return;
    }

    const picked = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      base64: true,
      quality: 0.6,
    });

    if (picked.canceled || !picked.assets?.[0]?.base64) {
      return;
    }

    const asset = picked.assets[0];
    setAnalyzing(true);
    try {
      const response = await observerApi.analyzeCapture({
        image_base64: asset.base64 || undefined,
        mime_type: asset.mimeType || 'image/jpeg',
        source_hint: 'screen',
      });

      setLastResult(response.message, response.detection?.id ?? null);
      if (response.found) {
        queryClient.invalidateQueries({ queryKey: ['approvals'] });
        queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] });
      }
    } catch (err) {
      const apiErr = err as ApiError;
      setError(apiErr?.message || 'Screen analysis failed. Check backend connection.');
    } finally {
      setAnalyzing(false);
    }
  };

  return {
    nativeAvailable,
    isActive,
    permissionGranted,
    isAnalyzing,
    captureSpeed,
    error,
    lastMessage,
    lastDetectionId,
    changeCaptureSpeed,
    startObservation,
    stopObservation,
    analyzeScreenshot,
  };
}
