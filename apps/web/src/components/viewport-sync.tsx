'use client';

import { useEffect } from 'react';

/**
 * Publica el viewport visual en variables CSS (`--akari-viewport-height`,
 * `--akari-viewport-offset-top` y `--akari-keyboard-inset`) y marca el documento
 * con `data-keyboard-open` mientras el teclado virtual reduce el área visible.
 * En iOS el viewport de layout no cambia al abrir el teclado, así que el shell y
 * las capas fijas necesitan estas medidas para no quedar tapados.
 */
export function ViewportSync() {
  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return;
    const root = document.documentElement;

    const sync = () => {
      const height = Math.round(viewport.height);
      const offsetTop = Math.max(0, Math.round(viewport.offsetTop));
      const keyboardInset = Math.max(0, Math.round(window.innerHeight - height - offsetTop));
      const keyboardOpen = keyboardInset > 120;

      root.style.setProperty('--akari-viewport-height', `${height}px`);
      root.style.setProperty('--akari-viewport-offset-top', `${offsetTop}px`);
      root.style.setProperty('--akari-keyboard-inset', `${keyboardInset}px`);
      root.toggleAttribute('data-keyboard-open', keyboardOpen);
    };

    sync();
    viewport.addEventListener('resize', sync);
    viewport.addEventListener('scroll', sync);
    window.addEventListener('orientationchange', sync);

    return () => {
      viewport.removeEventListener('resize', sync);
      viewport.removeEventListener('scroll', sync);
      window.removeEventListener('orientationchange', sync);
      root.style.removeProperty('--akari-viewport-height');
      root.style.removeProperty('--akari-viewport-offset-top');
      root.style.removeProperty('--akari-keyboard-inset');
      root.removeAttribute('data-keyboard-open');
    };
  }, []);

  return null;
}
