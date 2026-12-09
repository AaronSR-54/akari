import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AkariDB, createCodec, type DataCodec } from '@akari/data';

const holder = vi.hoisted(() => ({
  db: null as AkariDB | null,
  codec: null as DataCodec | null,
  refresh: null as (() => Promise<void>) | null,
}));

vi.mock('@web/components/providers', () => ({
  useData: () => ({ db: holder.db, codec: holder.codec }),
}));

vi.mock('@web/components/vault-context', () => ({
  useVault: () => ({ refresh: holder.refresh }),
}));

import { useSettingsStorage } from '@web/hooks/screens/use-settings-storage';

// La copia cifrada deriva PBKDF2 con 600.000 iteraciones y la suite paralela
// puede acercarse al timeout por defecto.
vi.setConfig({ testTimeout: 20_000 });

let db: AkariDB;
const PASSCODE = 'contraseña-larga';

beforeEach(() => {
  db = new AkariDB(`test-settings-${Math.random().toString(36).slice(2)}`);
  holder.db = db;
  holder.codec = createCodec();
  holder.refresh = vi.fn().mockResolvedValue(undefined);
});

afterEach(async () => {
  await db.delete();
  holder.db = null;
  holder.codec = null;
});

describe('almacenamiento de Ajustes', () => {
  it('exporta una copia cifrada y la vuelve a importar con la contraseña', async () => {
    const { result } = renderHook(() => useSettingsStorage());
    await waitFor(() => expect(result.current.storage).not.toBeNull());

    const json = await act(() => result.current.exportBackupJson(PASSCODE));
    const parsed = JSON.parse(json) as { format?: string; ciphertext?: string };
    expect(parsed.format).toBe('akari-backup-v1');
    expect(parsed.ciphertext).toBeTruthy();

    const read = await act(() =>
      result.current.readBackupFile(new File([json], 'copia.json', { type: 'application/json' })),
    );
    expect(read.kind).toBe('encrypted');
    if (read.kind !== 'encrypted') return;

    const imported = await act(() => result.current.importEncrypted(read.payload, PASSCODE));
    expect(imported.imported).toBeGreaterThanOrEqual(0);

    await expect(
      act(() => result.current.importEncrypted(read.payload, 'contraseña-errónea')),
    ).rejects.toThrow(/descifrar/);
  });

  it('detecta el JSON legado y lo importa tras confirmación', async () => {
    const { result } = renderHook(() => useSettingsStorage());
    await waitFor(() => expect(result.current.storage).not.toBeNull());

    const legacy = {
      app: 'akari',
      schemaVersion: 2,
      exportedAt: '2026-01-01T00:00:00.000Z',
      warning: { encrypted: false, message: 'sin cifrar' },
      data: {
        accounts: [],
        movements: [],
        recurrences: [],
        installments: [],
        groups: [],
        groupExpenses: [],
        transfers: [],
        settings: [],
      },
    };
    const read = await act(() =>
      result.current.readBackupFile(
        new File([JSON.stringify(legacy)], 'copia.json', { type: 'application/json' }),
      ),
    );
    expect(read.kind).toBe('legacy');
    await act(() => result.current.importLegacy(legacy));
  });

  it('carga los datos de ejemplo y resetea la base local refrescando la bóveda', async () => {
    const { result } = renderHook(() => useSettingsStorage());
    await waitFor(() => expect(result.current.storage).not.toBeNull());

    await act(() => result.current.loadDemo());
    expect(await db.accounts.count()).toBeGreaterThan(0);

    await act(() => result.current.reset());
    expect(await db.accounts.count()).toBe(0);
    expect(holder.refresh).toHaveBeenCalled();
  });
});
