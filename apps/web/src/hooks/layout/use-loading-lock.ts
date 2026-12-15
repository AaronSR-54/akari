'use client';

import { useEffect } from 'react';

/** Bloquea el scroll del documento mientras la pantalla de carga está fija. */
export function useLoadingLock(active: boolean) {
  useEffect(() => {
    if (!active) return;
    const root = document.documentElement;
    root.dataset.loadingLock = 'true';
    return () => {
      delete root.dataset.loadingLock;
    };
  }, [active]);
}
