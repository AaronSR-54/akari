const DEMO_MODE_STORAGE_KEY = 'akari-demo-mode';

type DemoModeResolution = {
  isDevelopment: boolean;
  envFlag: string | undefined;
  stored: string | null;
};

/**
 * Resuelve el modo demo a partir del entorno y de la elección guardada en el
 * navegador. `--no-demo` fija el entorno a `0` y gana siempre.
 */
export function resolveDemoMode({
  isDevelopment,
  envFlag,
  stored,
}: DemoModeResolution): boolean {
  if (!isDevelopment || envFlag === '0') return false;
  if (stored === '1') return true;
  if (stored === '0') return false;
  return envFlag === '1';
}

export function isDemoModeAvailable(): boolean {
  return (
    process.env.NODE_ENV === 'development' && process.env.NEXT_PUBLIC_AKARI_DEMO_MODE !== '0'
  );
}

function readStoredPreference(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage.getItem(DEMO_MODE_STORAGE_KEY);
  } catch {
    return null;
  }
}

/** Modo demo efectivo al arrancar. En el servidor solo cuenta el entorno. */
export function resolveCurrentDemoMode(): boolean {
  return resolveDemoMode({
    isDevelopment: process.env.NODE_ENV === 'development',
    envFlag: process.env.NEXT_PUBLIC_AKARI_DEMO_MODE,
    stored: readStoredPreference(),
  });
}

/** Guarda la elección de la persona. La app debe recargarse para aplicarla. */
export function writeDemoModePreference(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(DEMO_MODE_STORAGE_KEY, enabled ? '1' : '0');
  } catch {
    // Sin almacenamiento local se mantiene el valor del entorno hasta recargar.
  }
}

/** Base local separada para que la demo no comparta espacio con los datos reales. */
export const demoDatabaseName = 'akari-demo';
