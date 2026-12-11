/**
 * Duración de un ciclo completo de la animación del loader. Debe coincidir con
 * `--akari-loader-cycle` de `globals.css`; el componente la publica como
 * variable CSS para que ambos valores no se separen.
 */
export const LOADER_CYCLE_MS = 3400;

/** Tiempo mínimo con el loader visible antes de dejar entrar en la app. */
export const LOADER_BOOT_MIN_MS = LOADER_CYCLE_MS;
