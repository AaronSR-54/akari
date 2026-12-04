'use client';

import { useLayoutEffect, useState, type RefObject } from 'react';

/**
 * Número de filas completas que caben en un contenedor con una altura de fila
 * constante. Mide el contenedor, nunca las filas, para no crear bucles.
 */
export function useFitCount(
  ref: RefObject<HTMLElement | null>,
  rowHeight: number,
  minimum = 1,
  trigger?: unknown,
): number {
  const [count, setCount] = useState(minimum);

  useLayoutEffect(() => {
    const element = ref.current;
    if (!element || rowHeight <= 0) return;
    const update = () => {
      const available = element.clientHeight;
      setCount(Math.max(minimum, Math.floor(available / rowHeight)));
    };
    update();
    const observer =
      typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(update);
    observer?.observe(element);
    return () => observer?.disconnect();
  }, [ref, rowHeight, minimum, trigger]);

  return count;
}
