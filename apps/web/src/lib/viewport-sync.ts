const KEYBOARD_MIN_INSET = 120;

export type ViewportSyncValues = {
  height: number;
  offsetTop: number;
  keyboardInset: number;
  keyboardOpen: boolean;
};

/**
 * Traduce las medidas del viewport visual a las variables que publica la app.
 * En iOS el viewport de layout no cambia al abrir el teclado, así que el shell
 * y las capas fijas necesitan estas medidas para no quedar tapados.
 */
export function viewportSyncValues({
  height,
  innerHeight,
  offsetTop,
}: {
  height: number;
  innerHeight: number;
  offsetTop: number;
}): ViewportSyncValues {
  const roundedHeight = Math.round(height);
  const roundedOffsetTop = Math.max(0, Math.round(offsetTop));
  const keyboardInset = Math.max(0, Math.round(innerHeight - roundedHeight - roundedOffsetTop));
  return {
    height: roundedHeight,
    offsetTop: roundedOffsetTop,
    keyboardInset,
    keyboardOpen: keyboardInset > KEYBOARD_MIN_INSET,
  };
}
