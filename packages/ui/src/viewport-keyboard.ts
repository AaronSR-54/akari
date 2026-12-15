'use client';

import { useEffect, useState, type RefObject } from 'react';

export const KEYBOARD_MIN_INSET = 120;

export type ViewportKeyboard = { open: boolean; height: number; offsetTop: number };

export function viewportKeyboardMetrics({
  height,
  innerHeight,
  offsetTop,
}: {
  height: number;
  innerHeight: number;
  offsetTop: number;
}): ViewportKeyboard {
  const roundedHeight = Math.round(height);
  const roundedOffsetTop = Math.max(0, Math.round(offsetTop));
  const open = innerHeight - roundedHeight - roundedOffsetTop > KEYBOARD_MIN_INSET;
  return open
    ? { open: true, height: roundedHeight, offsetTop: roundedOffsetTop }
    : { open: false, height: 0, offsetTop: 0 };
}

/**
 * Detecta el teclado virtual comparando el viewport visual con la ventana de
 * layout. En iOS el teclado reduce `visualViewport` sin cambiar el layout, así
 * que las hojas fijas quedarían tapadas si no se ajustan a estas medidas.
 */
export function useViewportKeyboard(): ViewportKeyboard {
  const [state, setState] = useState<ViewportKeyboard>({
    open: false,
    height: 0,
    offsetTop: 0,
  });

  useEffect(() => {
    const viewport = typeof window === 'undefined' ? null : window.visualViewport;
    if (!viewport) return;

    const sync = () => {
      const next = viewportKeyboardMetrics({
        height: viewport.height,
        innerHeight: window.innerHeight,
        offsetTop: viewport.offsetTop,
      });
      setState((current) =>
        current.open === next.open &&
        current.height === next.height &&
        current.offsetTop === next.offsetTop
          ? current
          : next,
      );
    };

    sync();
    viewport.addEventListener('resize', sync);
    viewport.addEventListener('scroll', sync);
    return () => {
      viewport.removeEventListener('resize', sync);
      viewport.removeEventListener('scroll', sync);
    };
  }, []);

  return state;
}

/** Mantiene visible el control enfocado dentro del viewport que deja el teclado. */
export function useRevealFocusedInKeyboard({
  panelRef,
  enabled,
  height,
  offsetTop = 0,
}: {
  panelRef: RefObject<HTMLElement | null>;
  enabled: boolean;
  height: number;
  offsetTop?: number;
}) {
  useEffect(() => {
    if (!enabled) return;
    const panel = panelRef.current;
    if (!panel) return;

    const reveal = () => {
      const active = document.activeElement as HTMLElement | null;
      if (!active || !panel.contains(active)) return;
      const scroller = active.closest<HTMLElement>('[data-modal-scroll]');
      if (!scroller || height <= 0) {
        active.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
        return;
      }
      const rect = active.getBoundingClientRect();
      const visibleTop = offsetTop;
      const visibleBottom = offsetTop + height;
      const margin = 16;
      if (rect.bottom > visibleBottom - margin) {
        scroller.scrollTop += rect.bottom - (visibleBottom - margin);
      } else if (rect.top < visibleTop + margin) {
        scroller.scrollTop -= visibleTop + margin - rect.top;
      }
    };

    let scheduled = false;
    const schedule = () => {
      if (scheduled) return;
      scheduled = true;
      queueMicrotask(() => {
        scheduled = false;
        reveal();
      });
    };

    schedule();
    panel.addEventListener('focusin', schedule);
    return () => {
      panel.removeEventListener('focusin', schedule);
    };
  }, [enabled, height, offsetTop, panelRef]);
}
