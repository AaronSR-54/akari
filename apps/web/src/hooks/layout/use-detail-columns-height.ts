'use client';

import { useLayoutEffect, type RefObject } from 'react';

/**
 * Alto disponible de las columnas de detalle: el calendario se estira y la
 * columna hace scroll por dentro si no cabe.
 */
export function useDetailColumnsHeight({
  ref,
  resetKey,
}: {
  ref: RefObject<HTMLDivElement | null>;
  resetKey: string;
}) {
  useLayoutEffect(() => {
    const columns = ref.current;
    if (!columns) return;
    const scroll = columns.closest<HTMLElement>('[data-shell-scroll]');
    if (!scroll) return;
    const update = () => {
      columns.style.removeProperty('height');
      if (!window.matchMedia('(min-width: 1024px)').matches) return;
      const styles = window.getComputedStyle(scroll);
      const padTop = Number.parseFloat(styles.paddingTop) || 0;
      const padBottom = Number.parseFloat(styles.paddingBottom) || 0;
      const contentTop = scroll.getBoundingClientRect().top + padTop;
      const rowTop = columns.getBoundingClientRect().top - contentTop + scroll.scrollTop;
      const available = Math.max(scroll.clientHeight - padTop - padBottom - rowTop - 16, 0);
      if (available > 0) columns.style.height = `${available}px`;
    };
    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, [ref, resetKey]);
}
