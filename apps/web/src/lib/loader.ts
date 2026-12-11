/**
 * Duración de un ciclo completo de la animación del loader. Debe coincidir con
 * `--akari-loader-cycle` de `globals.css`; el componente la publica como
 * variable CSS para que ambos valores no se separen.
 */
export const LOADER_CYCLE_MS = 3400;

/**
 * Momento del ciclo en el que la palabra ya está completamente abierta y el
 * punto ha vuelto al suelo (39,5 %–65,5 % del ciclo). Se congela un poco
 * después del inicio de ese tramo para no pillar la transición.
 */
export const LOADER_FREEZE_MS = Math.round(LOADER_CYCLE_MS * 0.412);

/** Pausa con la palabra completa antes de dejar entrar en la app. */
export const LOADER_HOLD_MS = 250;

/** Tiempo mínimo con el loader visible antes de revelar la app. */
export const LOADER_BOOT_MIN_MS = LOADER_FREEZE_MS + LOADER_HOLD_MS;

/**
 * Salida del loader: la cortina entera sube y deja ver la app que ya está
 * pintada debajo. Debe coincidir con `--akari-loader-exit` de `globals.css`;
 * el componente la publica como variable CSS.
 */
export const LOADER_EXIT_MS = 420;
