import { describe, expect, it } from 'vitest';
import { createTemporarySessionStore, type TemporarySessionStorage } from '@web/lib/temporary-session';

function fakeStorage(): TemporarySessionStorage {
  const values = new Map<string, string>();
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => {
      values.set(key, value);
    },
    removeItem: (key) => {
      values.delete(key);
    },
  };
}

const fixedNow = new Date('2026-11-30T10:00:00.000Z');

describe('sesión temporal', () => {
  it('crea una sesión, la relee y la borra', () => {
    const store = createTemporarySessionStore(fakeStorage());

    const session = store.start(fixedNow);
    expect(session.id).toMatch(/^tmp_/);
    expect(session.startedAt).toBe('2026-11-30T10:00:00.000Z');
    expect(store.read()).toEqual(session);

    store.clear();
    expect(store.read()).toBeNull();
  });

  it('es idempotente mientras la sesión siga activa', () => {
    const store = createTemporarySessionStore(fakeStorage());

    const first = store.start(fixedNow);
    const second = store.start(new Date('2026-11-30T11:00:00.000Z'));

    expect(second).toEqual(first);
  });

  it('ignora un valor corrupto y permite crear una sesión nueva', () => {
    const storage = fakeStorage();
    storage.setItem('akari:temporary-session', '{no es json');
    const store = createTemporarySessionStore(storage);

    expect(store.read()).toBeNull();
    expect(store.start(fixedNow).id).toMatch(/^tmp_/);
  });

  it('sigue funcionando en memoria cuando localStorage no está disponible', () => {
    const store = createTemporarySessionStore(null);

    const session = store.start(fixedNow);
    expect(store.read()).toEqual(session);
    expect(() => store.clear()).not.toThrow();
    expect(store.read()).toBeNull();
  });

  it('no lanza si el almacenamiento rechaza la escritura o el borrado', () => {
    const blocked: TemporarySessionStorage = {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('blocked');
      },
      removeItem: () => {
        throw new Error('blocked');
      },
    };
    const store = createTemporarySessionStore(blocked);

    expect(() => store.start(fixedNow)).not.toThrow();
    expect(store.read()?.id).toMatch(/^tmp_/);
    expect(() => store.clear()).not.toThrow();
    expect(store.read()).toBeNull();
  });
});
