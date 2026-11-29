import { useEffect } from 'react';
import { AppState } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { addSharedTextListener, getSharedText } from 'screen-observer';
import { AppStackParamList } from '../navigation/types';

export function useShareReceiver() {
  const navigation = useNavigation<NativeStackNavigationProp<AppStackParamList>>();

  useEffect(() => {
    const openRemember = (sharedText: string) => {
      const clean = sharedText.trim();
      if (!clean) return;
      navigation.navigate('Settings', {
        screen: 'Remember',
        params: { initialText: clean },
      });
    };

    const checkPendingShare = async () => {
      const text = await getSharedText();
      if (text) {
        openRemember(text);
      }
    };

    checkPendingShare();

    const shareSub = addSharedTextListener(openRemember);
    const appStateSub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        checkPendingShare();
      }
    });

    return () => {
      shareSub.remove();
      appStateSub.remove();
    };
  }, [navigation]);
}
