import { describe, expect, it } from 'vitest';
import {
  NATIVE_AUTH_REDIRECT,
  authRedirectTo,
  readNativeAuthCode,
} from '@web/lib/native-auth';

describe('authRedirectTo', () => {
  it('vuelve a la app por su esquema cuando corre en nativo', () => {
    expect(authRedirectTo('https://akari.example.com', true)).toBe(NATIVE_AUTH_REDIRECT);
  });

  it('vuelve a la ruta de acceso en el navegador', () => {
    expect(authRedirectTo('https://akari.example.com', false)).toBe(
      'https://akari.example.com/entrar',
    );
  });

  it('no inventa destino sin origen en el navegador', () => {
    expect(authRedirectTo(undefined, false)).toBeUndefined();
  });
});

describe('readNativeAuthCode', () => {
  it('extrae el código del retorno propio', () => {
    expect(readNativeAuthCode('com.akarifinance.app://auth-callback?code=abc123')).toBe('abc123');
  });

  it('ignora una dirección que no es del esquema propio', () => {
    expect(readNativeAuthCode('https://akari.example.com/entrar?code=abc123')).toBeNull();
  });

  it('devuelve null con una dirección inválida', () => {
    expect(readNativeAuthCode('no es una url')).toBeNull();
  });

  it('devuelve null cuando el retorno no trae código', () => {
    expect(readNativeAuthCode('com.akarifinance.app://auth-callback')).toBeNull();
  });
});
