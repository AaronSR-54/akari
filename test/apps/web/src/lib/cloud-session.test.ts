import { afterEach, describe, expect, it } from 'vitest';
import {
  CLOUD_OWNERSHIP_MESSAGE,
  clearConnectIntent,
  cloudAuthMessage,
  cloudConnectMode,
  cloudErrorMessage,
  cloudProfileKey,
  readConnectIntent,
  rememberConnectIntent,
} from '@web/lib/cloud-session';

afterEach(() => {
  clearConnectIntent();
});

describe('sesión de nube', () => {
  it('recuerda y lee la intención de conexión, con descarga por defecto', () => {
    expect(readConnectIntent()).toBe('download');
    rememberConnectIntent('upload');
    expect(readConnectIntent()).toBe('upload');
    clearConnectIntent();
    expect(readConnectIntent()).toBe('download');
  });

  it('mantiene la cuenta existente y usa la intención solo al adoptar', () => {
    expect(cloudConnectMode('user-1')).toBe('keep');
    rememberConnectIntent('upload');
    expect(cloudConnectMode(null)).toBe('upload');
  });

  it('traduce los errores de autenticación frecuentes', () => {
    expect(cloudAuthMessage({ message: 'Invalid login credentials' }, 'signin')).toBe(
      'Email o contraseña incorrectos.',
    );
    expect(cloudAuthMessage({ message: 'Email not confirmed' }, 'signin')).toBe(
      'Confirma tu correo antes de entrar. Revisa tu bandeja de entrada.',
    );
    expect(cloudAuthMessage({ message: 'User already registered' }, 'signup')).toBe(
      'Ya existe una cuenta con ese email.',
    );
    expect(cloudAuthMessage({ message: 'Password should be at least 6' }, 'signup')).toBe(
      'La contraseña debe tener al menos 8 caracteres.',
    );
    expect(cloudAuthMessage({ message: 'Rate limit exceeded' }, 'signin')).toBe(
      'Demasiados intentos seguidos. Espera un momento y vuelve a probar.',
    );
    expect(cloudAuthMessage({ message: 'Provider is not enabled' }, 'signin')).toBe(
      'El acceso con Google no está disponible en esta instalación.',
    );
    expect(cloudAuthMessage({ message: 'otro' }, 'signin')).toBe(
      'No se ha podido iniciar sesión. Revisa tus datos.',
    );
    expect(cloudAuthMessage({ message: 'otro' }, 'signup')).toBe(
      'No se ha podido crear la cuenta. Inténtalo de nuevo.',
    );
  });

  it('conserva el mensaje de error propio y usa el genérico si falta', () => {
    expect(cloudErrorMessage(new Error('Sin red'))).toBe('Sin red');
    expect(cloudErrorMessage('texto')).toBe(
      'No se ha podido sincronizar. Los cambios siguen guardados en este dispositivo.',
    );
  });

  it('compara perfiles por nombre, divisa y día de ingreso', () => {
    expect(cloudProfileKey({ displayName: 'Ana', currency: 'EUR', incomeDay: 25 })).toBe(
      'Ana|EUR|25',
    );
    expect(CLOUD_OWNERSHIP_MESSAGE).toContain('vinculado a otra cuenta');
  });
});
