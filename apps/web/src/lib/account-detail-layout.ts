/**
 * Geometría del detalle de cuenta: topes de sticky, altura de la gráfica,
 * máscara inferior y relleno de la columna derecha.
 */

/** Tope superior del saldo: se queda en su posición natural sin subir sobre la fila. */
export function computeHeroTop(rowTop: number, heroHeight: number): number {
  return Math.max(rowTop - heroHeight, 0);
}

/** Altura de la gráfica entre un mínimo legible y un máximo que no rompe la fila. */
export function computeChartHeight({
  available,
  balanceHeight,
  detailsHeight,
  gap = 16,
  min = 128,
  max = 356,
}: {
  available: number;
  balanceHeight: number;
  detailsHeight: number;
  gap?: number;
  min?: number;
  max?: number;
}): number {
  const height = available - balanceHeight - detailsHeight - gap;
  return Math.min(Math.max(height, min), max);
}

/** Máscara de salida inferior de la columna derecha; `null` cuando no hace falta. */
export function computeRightMask({
  scrollBottom,
  rightTop,
  height,
  edge = 20,
}: {
  scrollBottom: number;
  rightTop: number;
  height: number;
  edge?: number;
}): string | null {
  const visibleBottom = Math.min(Math.max(scrollBottom - rightTop, 0), height);
  const bottomBand = Math.min(edge, height - visibleBottom);
  if (bottomBand < 1) return null;
  return `linear-gradient(to bottom, var(--color-overlay-scrim) ${visibleBottom - bottomBand}px, transparent ${visibleBottom}px)`;
}

/** Relleno que hace terminar la columna derecha a la altura de la izquierda. */
export function computeRightPad({
  contentHeight,
  leftBottom,
  visibleHeight,
}: {
  contentHeight: number;
  leftBottom: number;
  visibleHeight: number;
}): number {
  return contentHeight > leftBottom ? Math.max(0, Math.round(visibleHeight - leftBottom)) : 0;
}
