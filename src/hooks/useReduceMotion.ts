import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';
import { useThemeStore } from '../store/useThemeStore';

export function useReduceMotion(): boolean {
  const userPref = useThemeStore((s) => s.reduceMotion);
  const [osReduce, setOsReduce] = useState(false);

  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((enabled) => {
        if (mounted) setOsReduce(Boolean(enabled));
      })
      .catch(() => {});

    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', (enabled) => {
      if (mounted) setOsReduce(Boolean(enabled));
    });
    return () => {
      mounted = false;
      sub.remove();
    };
  }, []);

  return userPref || osReduce;
}
