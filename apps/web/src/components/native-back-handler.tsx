'use client';

import { useEffect } from 'react';

type CapacitorWindow = Window & {
  Capacitor?: { isNativePlatform?: () => boolean };
};

/**
 * Enlaza el botón atrás de Android con el historial de la app: retrocede si
 * hay navegación y sale solo en la raíz. En web no carga nada de Capacitor.
 */
export function NativeBackHandler() {
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (!(window as CapacitorWindow).Capacitor?.isNativePlatform?.()) return;

    let active = true;
    let removeListener: (() => void) | undefined;

    const attach = async () => {
      const { Capacitor } = await import('@capacitor/core');
      if (!active || !Capacitor.isNativePlatform()) return;
      const { App } = await import('@capacitor/app');
      const handle = await App.addListener('backButton', ({ canGoBack }) => {
        if (canGoBack) {
          window.history.back();
          return;
        }
        void App.exitApp();
      });
      removeListener = () => {
        void handle.remove();
      };
    };

    void attach().catch(() => undefined);

    return () => {
      active = false;
      removeListener?.();
    };
  }, []);

  return null;
}
