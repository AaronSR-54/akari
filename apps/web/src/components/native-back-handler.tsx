'use client';

import { useNativeBackHandler } from '../hooks/screens/use-native-back-handler';

/** Enlaza el botón atrás de Android con el historial de la app. */
export function NativeBackHandler() {
  useNativeBackHandler();
  return null;
}
