'use client';

import { useEffect } from 'react';

/**
 * Registra el service worker solo en producción. En desarrollo desregistra
 * cualquier versión previa y limpia sus cachés para que `next dev` no sirva
 * código de un build de producción anterior.
 */
export function useServiceWorkerRegistrar(enabled: boolean) {
  useEffect(() => {
    if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;

    const prepare = async () => {
      if (enabled) {
        try {
          await navigator.serviceWorker.register('/sw.js', { scope: '/' });
        } catch {
          // La app sigue funcionando sin service worker.
        }
        return;
      }

      try {
        const registrations = await navigator.serviceWorker.getRegistrations();
        await Promise.all(registrations.map((registration) => registration.unregister()));
        if (typeof caches === 'undefined') return;
        const keys = await caches.keys();
        await Promise.all(
          keys
            .filter((key) => key.startsWith('akari-'))
            .map((key) => caches.delete(key)),
        );
      } catch {
        // En desarrollo, una limpieza fallida no debe romper la app.
      }
    };

    void prepare();
  }, [enabled]);
}
