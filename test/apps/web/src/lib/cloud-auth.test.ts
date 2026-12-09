import { describe, expect, it } from 'vitest';
import {
  cloudAuthDisplayName,
  cloudAuthErrorMessage,
  isValidCloudEmail,
  switchCloudAuthMode,
  validateCloudAuthSubmit,
  validateCloudEmailStep,
  validateCloudPassword,
} from '@web/lib/cloud-auth';

describe('validación de acceso', () => {
  it('valida el email del paso intermedio', () => {
    expect(isValidCloudEmail('a@b.co')).toBe(true);
    expect(isValidCloudEmail('a@b')).toBe(false);
    expect(validateCloudEmailStep('')).toBe('Escribe un email válido.');
    expect(validateCloudEmailStep('a@b.co')).toBeNull();
  });

  it('exige ocho caracteres de contraseña', () => {
    expect(validateCloudPassword('1234567')).toBe(
      'La contraseña debe tener al menos 8 caracteres.',
    );
    expect(validateCloudPassword('12345678')).toBeNull();
  });

  it('valida el envío por orden', () => {
    const base = { mode: 'signup' as const, email: '', password: '', confirmPassword: '' };

    expect(validateCloudAuthSubmit(base)).toBe('Escribe tu email.');
    expect(validateCloudAuthSubmit({ ...base, email: 'a@b.co' })).toBe(
      'La contraseña debe tener al menos 8 caracteres.',
    );
    expect(
      validateCloudAuthSubmit({
        ...base,
        email: 'a@b.co',
        password: '12345678',
      }),
    ).toBe('Repite la contraseña.');
    expect(
      validateCloudAuthSubmit({
        ...base,
        email: 'a@b.co',
        password: '12345678',
        confirmPassword: '87654321',
      }),
    ).toBe('Las contraseñas no coinciden.');
    expect(
      validateCloudAuthSubmit({
        ...base,
        email: 'a@b.co',
        password: '12345678',
        confirmPassword: '12345678',
      }),
    ).toBeNull();
  });

  it('no pide confirmación al iniciar sesión', () => {
    expect(
      validateCloudAuthSubmit({
        mode: 'signin',
        email: 'a@b.co',
        password: '12345678',
        confirmPassword: '',
      }),
    ).toBeNull();
  });
});

describe('transiciones', () => {
  it('reinicia los pasos y orienta la animación al cambiar de modo', () => {
    expect(switchCloudAuthMode('signup')).toMatchObject({
      mode: 'signup',
      signupStep: 'email',
      signinStep: 'credentials',
      confirmPassword: '',
      swapDirection: 'right',
    });
    expect(switchCloudAuthMode('signin')).toMatchObject({
      mode: 'signin',
      signupStep: 'email',
      signinStep: 'credentials',
      confirmPassword: '',
      swapDirection: 'left',
    });
  });

  it('resuelve el nombre visible y los errores', () => {
    expect(cloudAuthDisplayName('', 'ana@example.com')).toBe('ana');
    expect(cloudAuthDisplayName('Ana', 'ana@example.com')).toBe('Ana');
    expect(cloudAuthDisplayName('', '@')).toBe('Akari');
    expect(cloudAuthErrorMessage(new Error('Fallo'), 'otro')).toBe('Fallo');
    expect(cloudAuthErrorMessage('texto', 'otro')).toBe('otro');
  });
});
