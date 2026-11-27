import * as ImagePicker from 'expo-image-picker';
import { useQueryClient } from '@tanstack/react-query';
import {
  isScreenObserverAvailable,
  startScreenCapture,
  stopScreenCapture,
} from '../../../../modules/screen-observer';
import { observerApi } from '../../../api/endpoints/observer.api';
import { useObserverStore } from '../../../store/useObserverStore';
import { useAppModeStore } from '../../../store/useAppModeStore';
import { ApiError } from '../../../types/contracts';

export function useScreenObserver() {
  const queryClient = useQueryClient();
  const previewMode = useAppModeStore((s) => s.previewMode);
  const {
    isActive,
    permissionGranted,
    isAnalyzing,
    error,
    lastMessage,
    lastDetectionId,
    setActive,
    setAnalyzing,
    setError,
    setLastResult,
  } = useObserverStore();

  const nativeAvailable = isScreenObserverAvailable();

  const startObservation = async () => {
    setError(null);
    const res = await startScreenCapture();
    if (res.state === 'started') {
      setActive(true, true);
      setLastResult('Android MediaProjection active. Tap Stop when finished.', null);
    } else if (res.state === 'denied') {
      setActive(false, false);
      setError('Screen capture permission was denied.');
    } else {
      setActive(false, false);
      setError(
        res.detail ||
          'Native MediaProjection requires an Expo Development Build. Use "Analyze Screenshot" below to test real AI analysis in Expo Go.'
      );
    }
  };

  const stopObservation = async () => {
    setError(null);
    await stopScreenCapture();
    setActive(false, false);
    setLastResult('Observation stopped cleanly.', null);
  };

  /**
   * Permitted single-frame screenshot analysis (works in BOTH Expo Go and Dev Builds):
   * Lets you pick a real screenshot of an email, WhatsApp chat, or missed call
   * and sends it to POST /observer/analyze -> creates pending suggestions in Approvals.
   */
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
    error,
    lastMessage,
    lastDetectionId,
    startObservation,
    stopObservation,
    analyzeScreenshot,
  };
}
