const STORAGE_KEY = 'akari:vault:attempts';
const FREE_ATTEMPTS = 5;
const BASE_DELAY_MS = 30_000;
const MAX_DELAY_MS = 5 * 60_000;

type ThrottleState = {
  failures: number;
  blockedUntil: number;
};

function read(): ThrottleState {
  if (typeof localStorage === 'undefined') return { failures: 0, blockedUntil: 0 };
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '') as Partial<ThrottleState>;
    return {
      failures: typeof parsed.failures === 'number' ? parsed.failures : 0,
      blockedUntil: typeof parsed.blockedUntil === 'number' ? parsed.blockedUntil : 0,
    };
  } catch {
    return { failures: 0, blockedUntil: 0 };
  }
}

function write(state: ThrottleState): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Sin almacenamiento disponible, la espera queda solo en memoria.
  }
}

/** Milisegundos que faltan para poder reintentar el desbloqueo. */
export function unlockWaitMs(now = Date.now()): number {
  const state = read();
  return Math.max(0, state.blockedUntil - now);
}

export function registerUnlockFailure(now = Date.now()): number {
  const state = read();
  const failures = state.failures + 1;
  const delay =
    failures <= FREE_ATTEMPTS
      ? 0
      : Math.min(BASE_DELAY_MS * 2 ** (failures - FREE_ATTEMPTS - 1), MAX_DELAY_MS);
  write({ failures, blockedUntil: now + delay });
  return delay;
}

export function clearUnlockFailures(): void {
  write({ failures: 0, blockedUntil: 0 });
}

export function resetUnlockThrottleForTests(): void {
  clearUnlockFailures();
}
