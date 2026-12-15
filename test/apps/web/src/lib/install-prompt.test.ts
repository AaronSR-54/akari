import { describe, expect, it } from 'vitest';
import {
  detectInstallPlatform,
  isIosDevice,
  isStandaloneDisplay,
  resolveInstallState,
} from '@web/lib/install-prompt';

const chrome = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/140.0 Safari/537.36';
const iphone =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1';
const android = 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/140.0 Mobile Safari/537.36';

describe('install prompt helpers', () => {
  it('detecta iOS por user agent o por iPad con pantalla táctil', () => {
    expect(isIosDevice({ userAgent: iphone, platform: 'iPhone' })).toBe(true);
    expect(
      isIosDevice({ userAgent: chrome, platform: 'MacIntel', maxTouchPoints: 5 }),
    ).toBe(true);
    expect(isIosDevice({ userAgent: chrome, platform: 'Linux x86_64' })).toBe(false);
  });

  it('prioriza el contenedor nativo sobre el navegador', () => {
    expect(
      detectInstallPlatform({
        native: true,
        userAgent: iphone,
        platform: 'iPhone',
      }),
    ).toBe('native');
    expect(
      detectInstallPlatform({ native: false, userAgent: iphone, platform: 'iPhone' }),
    ).toBe('ios');
    expect(
      detectInstallPlatform({ native: false, userAgent: android, platform: 'Linux armv8l' }),
    ).toBe('android');
    expect(
      detectInstallPlatform({ native: false, userAgent: chrome, platform: 'Linux x86_64' }),
    ).toBe('desktop');
    expect(detectInstallPlatform({ native: false, userAgent: '', platform: '' })).toBe(
      'unknown',
    );
  });

  it('reconoce el modo standalone por media query o navigator', () => {
    expect(isStandaloneDisplay({ matchMediaMatches: true })).toBe(true);
    expect(isStandaloneDisplay({ matchMediaMatches: false, navigatorStandalone: true })).toBe(
      true,
    );
    expect(isStandaloneDisplay({ matchMediaMatches: false })).toBe(false);
  });

  it('deriva el estado visible de la instalación', () => {
    const base = {
      canPrompt: false,
      isStandalone: false,
      isNative: false,
      platform: 'desktop' as const,
    };
    expect(resolveInstallState({ ...base, isNative: true })).toBe('native');
    expect(resolveInstallState({ ...base, isStandalone: true })).toBe('installed');
    expect(resolveInstallState({ ...base, canPrompt: true })).toBe('prompt');
    expect(resolveInstallState({ ...base, platform: 'ios' })).toBe('ios');
    expect(resolveInstallState(base)).toBe('unsupported');
  });
});
