import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

import { useSettings } from '@/state/settingsStore';

export type HapticKind = 'move' | 'capture' | 'check' | 'gameEnd' | 'error';

/** Fires haptic feedback if supported and enabled. Failures are logged, never thrown. */
export function haptic(kind: HapticKind): void {
  if (Platform.OS === 'web' || !useSettings.getState().haptics) return;
  let p: Promise<void>;
  switch (kind) {
    case 'move':
      p = Haptics.selectionAsync();
      break;
    case 'capture':
      p = Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      break;
    case 'check':
      p = Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      break;
    case 'gameEnd':
      p = Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      break;
    case 'error':
      p = Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      break;
  }
  p.catch((e: unknown) => console.warn('[haptics]', e));
}
