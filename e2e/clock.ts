/**
 * Reloj fijo del E2E. La app lo recibe por `NEXT_PUBLIC_AKARI_NOW` y las
 * expectativas calculan las mismas fechas, sin depender del día real.
 */
export const E2E_NOW_ISO = process.env.NEXT_PUBLIC_AKARI_NOW ?? '2026-11-29T12:00:00';
export const E2E_NOW = new Date(E2E_NOW_ISO);
