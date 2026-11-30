export type SessionGateInput = {
  sessionReady: boolean;
  demoMode: boolean;
  hasUser: boolean;
};

/**
 * La compuerta solo decide cuando la sesión ya se ha comprobado. El modo demo
 * y las rutas públicas quedan fuera: AppShell solo envuelve el grupo de la app.
 */
export function shouldRedirectToLogin({ sessionReady, demoMode, hasUser }: SessionGateInput): boolean {
  return sessionReady && !demoMode && !hasUser;
}
