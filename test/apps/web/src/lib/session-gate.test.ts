import { describe, expect, it } from 'vitest';
import { shouldRedirectToLogin } from '@web/lib/session-gate';

describe('compuerta de sesión', () => {
  it('espera a que la sesión esté comprobada', () => {
    expect(shouldRedirectToLogin({ sessionReady: false, demoMode: false, hasUser: false })).toBe(
      false,
    );
  });

  it('redirige al login cuando no hay usuario', () => {
    expect(shouldRedirectToLogin({ sessionReady: true, demoMode: false, hasUser: false })).toBe(
      true,
    );
  });

  it('deja pasar a un usuario de nube o temporal', () => {
    expect(shouldRedirectToLogin({ sessionReady: true, demoMode: false, hasUser: true })).toBe(
      false,
    );
  });

  it('exime al modo demo', () => {
    expect(shouldRedirectToLogin({ sessionReady: true, demoMode: true, hasUser: false })).toBe(
      false,
    );
  });
});
