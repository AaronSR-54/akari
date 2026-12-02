/**
 * Modo demo de desarrollo.
 *
 * Se activa con `NEXT_PUBLIC_AKARI_DEMO_MODE=1` en `apps/web/.env.local` y
 * SOLO mientras corre `next dev`. Usa una IndexedDB aparte y desactiva la nube,
 * así que nunca toca los datos reales ni la cuenta conectada.
 */
export const demoModeEnabled =
  process.env.NODE_ENV === 'development' &&
  process.env.NEXT_PUBLIC_AKARI_DEMO_MODE === '1';

/** Base local separada para que la demo no comparta espacio con los datos reales. */
export const demoDatabaseName = 'akari-demo';
