import { afterEach, describe, expect, it } from 'vitest';
import {
  NATIVE_AUTH_REDIRECT,
  NATIVE_AUTH_UPDATE_MESSAGE,
  authRedirectTo,
  hasBrowserPlugin,
  readNativeAuthCode,
} from '@web/lib/native-auth';

function setCapacitor(value: null | { browser?: boolean }) {
  if (!value) {
    Reflect.deleteProperty(window, 'Capacitor');
    return;
  }
  Object.defineProperty(window, 'Capacitor', {
    configurable: true,
    value: {
      isNativePlatform: () => true,
      isPluginAvailable: (name: string) => name === 'Browser' && Boolean(value.browser),
    },
  });
}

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

describe('hasBrowserPlugin', () => {
  afterEach(() => setCapacitor(null));

  it('detecta el complemento en la app actual', () => {
    setCapacitor({ browser: true });
    expect(hasBrowserPlugin()).toBe(true);
  });

  it('lo da por ausente en una app anterior', () => {
    setCapacitor({ browser: false });
    expect(hasBrowserPlugin()).toBe(false);
  });

  it('no comprueba nada en web', () => {
    expect(hasBrowserPlugin()).toBe(false);
  });

  it('expone el aviso de actualización', () => {
    expect(NATIVE_AUTH_UPDATE_MESSAGE).toContain('Actualiza akari');
  });
});
