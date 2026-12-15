'use client';

import { useServiceWorkerRegistrar } from '../hooks/screens/use-service-worker-registrar';

export type ServiceWorkerRegistrarProps = {
  /** Permite forzar el registro o la limpieza en pruebas. */
  enabled?: boolean;
};

/**
 * Registra el service worker solo en producción. En desarrollo desregistra
 * cualquier versión previa y limpia sus cachés para que `next dev` no sirva
 * código de un build de producción anterior.
 */
export function ServiceWorkerRegistrar({
  enabled = process.env.NODE_ENV === 'production',
}: ServiceWorkerRegistrarProps) {
  useServiceWorkerRegistrar(enabled);

  return null;
}
