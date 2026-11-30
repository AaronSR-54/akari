export type TemporarySession = {
  id: string;
  startedAt: string;
};

export type TemporarySessionStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

const TEMPORARY_SESSION_KEY = 'akari:temporary-session';

function isTemporarySession(value: unknown): value is TemporarySession {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Partial<TemporarySession>;
  return typeof candidate.id === 'string' && candidate.id.length > 0 && typeof candidate.startedAt === 'string';
}

function createId(now: Date): string {
  const random = globalThis.crypto?.randomUUID?.();
  if (random) return `tmp_${random}`;
  return `tmp_${now.getTime()}_${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * Sesión de prueba sin cuenta. Vive en el navegador para sobrevivir a las
 * recargas y cae a memoria si el almacenamiento local está bloqueado.
 */
export function createTemporarySessionStore(storage: TemporarySessionStorage | null) {
  let memory: TemporarySession | null = null;

  const read = (): TemporarySession | null => {
    if (storage) {
      try {
        const raw = storage.getItem(TEMPORARY_SESSION_KEY);
        if (raw) {
          const parsed: unknown = JSON.parse(raw);
          if (isTemporarySession(parsed)) return parsed;
          storage.removeItem(TEMPORARY_SESSION_KEY);
        }
      } catch {
        // Almacenamiento bloqueado o JSON inválido: se usa la copia en memoria.
      }
    }
    return memory;
  };

  const start = (now = new Date()): TemporarySession => {
    const existing = read();
    if (existing) return existing;

    const session: TemporarySession = { id: createId(now), startedAt: now.toISOString() };
    memory = session;
    if (storage) {
      try {
        storage.setItem(TEMPORARY_SESSION_KEY, JSON.stringify(session));
      } catch {
        // Sin almacenamiento la sesión dura lo que dure esta pestaña.
      }
    }
    return session;
  };

  const clear = (): void => {
    memory = null;
    if (!storage) return;
    try {
      storage.removeItem(TEMPORARY_SESSION_KEY);
    } catch {
      // Sin efecto si localStorage no está disponible.
    }
  };

  return { read, start, clear };
}

function browserStorage(): TemporarySessionStorage | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

const defaultStore = createTemporarySessionStore(browserStorage());

export function readTemporarySession(): TemporarySession | null {
  return defaultStore.read();
}

export function startTemporarySession(now = new Date()): TemporarySession {
  return defaultStore.start(now);
}

export function clearTemporarySession(): void {
  defaultStore.clear();
}
