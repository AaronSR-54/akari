'use client';

import { useEffect, useRef, useState } from 'react';

/**
 * Monta el contenido de un bloque cuando se acerca al viewport y lo mantiene
 * montado después. Reduce el trabajo inicial de listas largas sin desmontar
 * filas al hacer scroll, que perdería foco, scroll o estado interno.
 *
 * Sin `IntersectionObserver` (tests, navegadores antiguos) se monta siempre:
 * el comportamiento visible es el mismo y solo se pierde la optimización.
 */
export function useNearViewport<T extends Element>({
  enabled = true,
  rootMargin = '600px',
}: {
  enabled?: boolean;
  rootMargin?: string;
} = {}) {
  const ref = useRef<T>(null);
  const [visible, setVisible] = useState(!enabled);

  useEffect(() => {
    if (!enabled) {
      setVisible(true);
      return;
    }
    if (typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }
    const element = ref.current;
    if (!element) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [enabled, rootMargin]);

  return { ref, visible };
}
