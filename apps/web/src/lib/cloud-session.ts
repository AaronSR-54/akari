/** Utilidades puras de la sesión de nube: intención, mensajes y perfil. */

const INTENT_KEY = 'akari:connect-intent';

export const CLOUD_OWNERSHIP_MESSAGE =
  'Este dispositivo ya está vinculado a otra cuenta. Desconecta y restablece los datos locales antes de usar una cuenta distinta.';

export type CloudConnectMode = 'upload' | 'download' | 'keep';

export function rememberConnectIntent(intent: 'upload' | 'download'): void {
  try {
    window.localStorage.setItem(INTENT_KEY, intent);
  } catch {
    // El almacenamiento local puede estar bloqueado; se usa la intención por defecto.
  }
}

export function readConnectIntent(): 'upload' | 'download' {
  try {
    return window.localStorage.getItem(INTENT_KEY) === 'upload' ? 'upload' : 'download';
  } catch {
    return 'download';
  }
}

export function clearConnectIntent(): void {
  try {
    window.localStorage.removeItem(INTENT_KEY);
  } catch {
    // Sin efecto si localStorage no está disponible.
  }
}

/** Traduce los errores de Supabase Auth a mensajes de la interfaz. */
export function cloudAuthMessage(error: { message: string }, action: 'signin' | 'signup'): string {
  const message = error.message.toLowerCase();
  if (message.includes('invalid login credentials')) return 'Email o contraseña incorrectos.';
  if (message.includes('email not confirmed')) {
    return 'Confirma tu correo antes de entrar. Revisa tu bandeja de entrada.';
  }
  if (message.includes('user already registered') || message.includes('already registered')) {
    return 'Ya existe una cuenta con ese email.';
  }
  if (message.includes('password should be at least')) {
    return 'La contraseña debe tener al menos 8 caracteres.';
  }
  if (message.includes('rate limit') || message.includes('too many')) {
    return 'Demasiados intentos seguidos. Espera un momento y vuelve a probar.';
  }
  if (message.includes('provider is not enabled') || message.includes('unsupported provider')) {
    return 'El acceso con Google no está disponible en esta instalación.';
  }
  return action === 'signin'
    ? 'No se ha podido iniciar sesión. Revisa tus datos.'
    : 'No se ha podido crear la cuenta. Inténtalo de nuevo.';
}

export function cloudErrorMessage(error: unknown): string {
  if (error instanceof Error && error.message) return error.message;
  return 'No se ha podido sincronizar. Los cambios siguen guardados en este dispositivo.';
}

export function cloudProfileKey(profile: {
  displayName: string;
  currency: string;
  incomeDay: number | null;
}): string {
  return `${profile.displayName}|${profile.currency}|${profile.incomeDay}`;
}

/** Decide qué hacer con los datos locales al adoptar una sesión. */
export function cloudConnectMode(owner: string | null): 'keep' | 'upload' | 'download' {
  if (owner) return 'keep';
  return readConnectIntent();
}
