'use client';

import { useLayoutEffect, useRef, useState } from 'react';

/**
 * Mide el contenido y devuelve una altura explícita para que la caja exterior
 * pueda animar sus cambios de tamaño. Si no hay `ResizeObserver` (por ejemplo
 * en pruebas sin DOM real) deja la altura sin fijar y el contenido fluye.
 */
export function useAnimatedHeight(offset = 0) {
  const contentRef = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState<number | undefined>();

  useLayoutEffect(() => {
    const content = contentRef.current;
    if (!content || typeof ResizeObserver === 'undefined') return;
    const update = () => setHeight(content.getBoundingClientRect().height + offset);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(content);
    return () => observer.disconnect();
  }, [offset]);

  return { contentRef, height };
}
