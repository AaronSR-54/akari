import { afterEach, describe, expect, it } from 'vitest';
import {
  clearUnlockFailures,
  registerUnlockFailure,
  unlockWaitMs,
} from '@web/lib/unlock-throttle';

afterEach(() => {
  clearUnlockFailures();
});

describe('espera tras intentos fallidos', () => {
  it('no bloquea los primeros intentos', () => {
    const now = 1_000_000;
    for (let attempt = 0; attempt < 5; attempt += 1) {
      expect(registerUnlockFailure(now)).toBe(0);
    }
    expect(unlockWaitMs(now)).toBe(0);
  });

  it('aumenta la espera de forma progresiva y la mantiene hasta vencer', () => {
    const now = 1_000_000;
    for (let attempt = 0; attempt < 5; attempt += 1) registerUnlockFailure(now);

    expect(registerUnlockFailure(now)).toBe(30_000);
    expect(unlockWaitMs(now)).toBe(30_000);
    expect(unlockWaitMs(now + 15_000)).toBe(15_000);
    expect(unlockWaitMs(now + 30_000)).toBe(0);
    expect(registerUnlockFailure(now + 30_000)).toBe(60_000);
    expect(registerUnlockFailure(now + 30_000)).toBe(120_000);
  });

  it('se reinicia tras un desbloqueo correcto', () => {
    const now = 1_000_000;
    for (let attempt = 0; attempt < 6; attempt += 1) registerUnlockFailure(now);
    expect(unlockWaitMs(now)).toBeGreaterThan(0);

    clearUnlockFailures();

    expect(unlockWaitMs(now)).toBe(0);
    expect(registerUnlockFailure(now)).toBe(0);
  });
});
