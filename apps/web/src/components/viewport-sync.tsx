'use client';

import { useViewportSync } from '../hooks/layout/use-viewport-sync';

/** Publica el viewport visual en variables CSS para el shell y las capas fijas. */
export function ViewportSync() {
  useViewportSync();
  return null;
}
