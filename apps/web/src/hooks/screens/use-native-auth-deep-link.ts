'use client';

import { useEffect } from 'react';
import { useCloud } from '../../components/cloud-provider';

type CapacitorWindow = Window & {
  Capacitor?: { isNativePlatform?: () => boolean };
};

/**
 * Recibe el retorno del acceso con Google en la app nativa, tanto si el proceso
 * estaba abierto (`appUrlOpen`) como si Android acaba de arrancarlo con el
 * enlace (`getLaunchUrl`). En web no carga nada de Capacitor.
 */
export function useNativeAuthDeepLink() {
  const cloud = useCloud();
  const enabled = cloud.enabled;
  const completeNativeSignIn = cloud.completeNativeSignIn;

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (!enabled) return;
    if (!(window as CapacitorWindow).Capacitor?.isNativePlatform?.()) return;

    let active = true;
    let removeListener: (() => void) | undefined;

    const attach = async () => {
      const { Capacitor } = await import('@capacitor/core');
      if (!active || !Capacitor.isNativePlatform()) return;
      const { App } = await import('@capacitor/app');

      const launch = await App.getLaunchUrl();
      if (!active) return;
      if (launch?.url) await completeNativeSignIn(launch.url);

      const handle = await App.addListener('appUrlOpen', ({ url }) => {
        void completeNativeSignIn(url);
      });
      if (!active) {
        await handle.remove();
        return;
      }
      removeListener = () => {
        void handle.remove();
      };
    };

    void attach().catch(() => undefined);

    return () => {
      active = false;
      removeListener?.();
    };
  }, [completeNativeSignIn, enabled]);
}
