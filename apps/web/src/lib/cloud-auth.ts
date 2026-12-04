export type CloudAuthMode = 'signup' | 'signin';
export type CloudSignupStep = 'email' | 'password';
export type CloudSigninStep = 'credentials' | 'local-data';
export type CloudPendingProvider = 'email' | 'google';
export type CloudAuthSwap = 'left' | 'right';
export type CloudAuthPending = 'submit' | 'google' | 'local-data' | null;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isValidCloudEmail(email: string): boolean {
  return EMAIL.test(email.trim());
}

export function validateCloudEmailStep(email: string): string | null {
  return isValidCloudEmail(email) ? null : 'Escribe un email válido.';
}

export function validateCloudPassword(password: string): string | null {
  return password.length < 8
    ? 'La contraseña debe tener al menos 8 caracteres.'
    : null;
}

export function validateCloudAuthSubmit({
  mode,
  email,
  password,
  confirmPassword,
}: {
  mode: CloudAuthMode;
  email: string;
  password: string;
  confirmPassword: string;
}): string | null {
  if (!email.trim()) return 'Escribe tu email.';
  const passwordError = validateCloudPassword(password);
  if (passwordError) return passwordError;
  if (mode === 'signup') {
    if (!confirmPassword) return 'Repite la contraseña.';
    if (password !== confirmPassword) return 'Las contraseñas no coinciden.';
  }
  return null;
}

export function switchCloudAuthMode(mode: CloudAuthMode): {
  mode: CloudAuthMode;
  signupStep: CloudSignupStep;
  signinStep: CloudSigninStep;
  confirmPassword: string;
  swapDirection: CloudAuthSwap;
  error: undefined;
  message: undefined;
} {
  return {
    mode,
    signupStep: 'email',
    signinStep: 'credentials',
    confirmPassword: '',
    swapDirection: mode === 'signup' ? 'right' : 'left',
    error: undefined,
    message: undefined,
  };
}

export function cloudAuthDisplayName(defaultName: string, email: string): string {
  return defaultName.trim() || email.trim().split('@')[0] || 'Akari';
}

export function cloudAuthErrorMessage(error: unknown, fallback: string): string {
  return error instanceof Error && error.message ? error.message : fallback;
}
