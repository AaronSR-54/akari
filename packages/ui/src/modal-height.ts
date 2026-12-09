'use client';

import { useEffect, useRef, type RefObject } from 'react';

/**
 * Anima los cambios de alto de un modal que mide su contenido.
 *
 * Mantiene una altura explícita mientras la modal está abierta: así el panel
 * conserva el alto anterior cuando cambia el contenido y se puede animar hasta
 * el nuevo. La altura se recalcula al cambiar la cabecera, el cuerpo o el pie y
 * al redimensionar la ventana; al cerrar se retira para no fijar el panel.
 */
export function useAnimatedModalHeight({
  open,
  enabled,
  panelRef,
  headerRef,
  bodyRef,
  footerRef,
}: {
  open: boolean;
  enabled: boolean;
  panelRef: RefObject<HTMLDivElement | null>;
  headerRef: RefObject<HTMLDivElement | null>;
  bodyRef: RefObject<HTMLDivElement | null>;
  footerRef: RefObject<HTMLDivElement | null>;
}) {
  const hasHeightRef = useRef(false);
  const scheduledRef = useRef(false);

  useEffect(() => {
    if (!open || !enabled) return;
    if (typeof ResizeObserver === 'undefined') return;
    const panel = panelRef.current;
    if (!panel) return;
    const targets = [headerRef.current, bodyRef.current, footerRef.current].filter(
      (element): element is HTMLDivElement => Boolean(element),
    );
    if (targets.length === 0) return;

    let disposed = false;

    const measure = () => {
      if (disposed || scheduledRef.current) return;
      scheduledRef.current = true;
      // La medida ocurre en una microtarea: antes de que el navegador pinte el
      // contenido nuevo, pero sin reentrar en el propio ResizeObserver.
      queueMicrotask(() => {
        scheduledRef.current = false;
        const current = panelRef.current;
        if (!current || disposed) return;

        const previous = current.getBoundingClientRect().height;
        current.style.height = 'auto';
        const next = current.getBoundingClientRect().height;

        if (!hasHeightRef.current) {
          current.style.height = `${next}px`;
          hasHeightRef.current = true;
          return;
        }
        if (Math.abs(next - previous) < 1) {
          current.style.height = `${next}px`;
          return;
        }

        current.style.height = `${previous}px`;
        // Fuerza el reflow para que el navegador registre el punto de partida.
        void current.offsetHeight;
        current.style.height = `${next}px`;
      });
    };

    const observer = new ResizeObserver(measure);
    targets.forEach((target) => observer.observe(target));
    measure();
    window.addEventListener('resize', measure);
    window.visualViewport?.addEventListener('resize', measure);

    return () => {
      disposed = true;
      observer.disconnect();
      window.removeEventListener('resize', measure);
      window.visualViewport?.removeEventListener('resize', measure);
      scheduledRef.current = false;
      hasHeightRef.current = false;
      const current = panelRef.current;
      if (current) current.style.height = '';
    };
  }, [open, enabled, panelRef, headerRef, bodyRef, footerRef]);
}
