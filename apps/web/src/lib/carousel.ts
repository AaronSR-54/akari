/**
 * Curva de entrada y salida suave (smoothstep). Su velocidad máxima es 1,5
 * veces la media, así que un salto de varias páginas no arranca ni frena a
 * golpes como el desplazamiento nativo.
 */
export function easeInOutSmooth(progress: number): number {
  return progress * progress * (3 - 2 * progress);
}

/** Normaliza el delta horizontal de la rueda a píxeles, sea línea o página. */
export function wheelDelta(event: Pick<WheelEvent, 'deltaMode' | 'deltaX'>): number {
  if (event.deltaMode === 1) return event.deltaX * 16;
  if (event.deltaMode === 2) return event.deltaX * 400;
  return event.deltaX;
}
