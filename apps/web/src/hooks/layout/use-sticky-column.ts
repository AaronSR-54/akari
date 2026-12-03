'use client';

import { useLayoutEffect, type RefObject } from 'react';

/**
 * Deja la columna fija con scroll propio cuando no cabe en la ventana.
 * Es el comportamiento compartido por el detalle de cuenta y Pagos.
 */
export function useStickyColumn<T extends HTMLElement>(
  ref: RefObject<T | null>,
  deps: readonly unknown[],
): void {
  useLayoutEffect(() => {
    const element = ref.current;
    const scroll = element?.closest<HTMLElement>('[data-shell-scroll]');
    if (!element || !scroll) return;

    const update = () => {
      element.style.removeProperty('max-height');
      element.style.removeProperty('overflow-y');
      if (!window.matchMedia('(min-width: 1024px)').matches) return;
      const padTop = Number.parseFloat(window.getComputedStyle(scroll).paddingTop) || 0;
      const available = scroll.clientHeight - padTop - 16;
      if (element.offsetHeight <= available) return;
      element.style.maxHeight = `${available}px`;
      element.style.overflowY = 'auto';
    };

    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, deps);
}
