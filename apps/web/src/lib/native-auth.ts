/** Utilidades del acceso con Google dentro del contenedor nativo. */

/** Esquema propio registrado en el proyecto nativo para volver del OAuth. */
export const NATIVE_AUTH_REDIRECT = 'com.akarifinance.app://auth-callback';

/** Aviso cuando el binario nativo es anterior al acceso por navegador del sistema. */
export const NATIVE_AUTH_UPDATE_MESSAGE =
  'Actualiza akari a la última versión para iniciar sesión con Google.';

type CapacitorWindow = Window & {
  Capacitor?: {
    isNativePlatform?: () => boolean;
    isPluginAvailable?: (name: string) => boolean;
  };
};

export function isNativePlatform(): boolean {
  if (typeof window === 'undefined') return false;
  return Boolean((window as CapacitorWindow).Capacitor?.isNativePlatform?.());
}

/**
 * Indica si el binario nativo registra el complemento que abre el navegador del
 * sistema. Las apps instaladas antes del acceso por deep link no lo traen.
 */
export function hasBrowserPlugin(): boolean {
  if (typeof window === 'undefined') return false;
  const capacitor = (window as CapacitorWindow).Capacitor;
  if (!capacitor?.isPluginAvailable) return false;
  try {
    return capacitor.isPluginAvailable('Browser');
  } catch {
    return false;
  }
}

/**
 * Destino del retorno OAuth: la app nativa vuelve por su esquema; el navegador
 * sigue volviendo a la ruta de acceso web.
 */
export function authRedirectTo(
  origin: string | undefined,
  native: boolean = isNativePlatform(),
): string | undefined {
  if (native) return NATIVE_AUTH_REDIRECT;
  return origin ? `${origin}/entrar` : undefined;
}

/**
 * Extrae el código PKCE de la URL con la que el sistema abre la app. Devuelve
 * `null` si la dirección no es válida, no usa el esquema propio o no trae código.
 */
export function readNativeAuthCode(url: string): string | null {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return null;
  }
  if (`${parsed.protocol}//${parsed.host}` !== 'com.akarifinance.app://auth-callback') {
    return null;
  }
  const code = parsed.searchParams.get('code');
  return code ? code : null;
}
