'use client';

import { useEffect } from 'react';
import { viewportSyncValues } from '../../lib/viewport-sync';

/**
 * Publica el viewport visual en variables CSS (`--akari-viewport-height`,
 * `--akari-viewport-offset-top` y `--akari-keyboard-inset`) y marca el documento
 * con `data-keyboard-open` mientras el teclado virtual reduce el área visible.
 */
export function useViewportSync() {
  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return;
    const root = document.documentElement;

    const sync = () => {
      const values = viewportSyncValues({
        height: viewport.height,
        innerHeight: window.innerHeight,
        offsetTop: viewport.offsetTop,
      });
      root.style.setProperty('--akari-viewport-height', `${values.height}px`);
      root.style.setProperty('--akari-viewport-offset-top', `${values.offsetTop}px`);
      root.style.setProperty('--akari-keyboard-inset', `${values.keyboardInset}px`);
      root.toggleAttribute('data-keyboard-open', values.keyboardOpen);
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
}
