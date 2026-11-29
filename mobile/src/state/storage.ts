import AsyncStorage from '@react-native-async-storage/async-storage';
import { createJSONStorage } from 'zustand/middleware';

/** Shared persistence backend for zustand stores. Data stays on device. */
export const appStorage = createJSONStorage(() => AsyncStorage);

/** Small unique id; sufficient for local records (not a security token). */
export function makeId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}
