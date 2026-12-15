'use client';

import { useNativeAuthDeepLink } from '../hooks/screens/use-native-auth-deep-link';

/** Recibe el retorno del acceso con Google en la app nativa. */
export function NativeAuthDeepLink() {
  useNativeAuthDeepLink();
  return null;
}
