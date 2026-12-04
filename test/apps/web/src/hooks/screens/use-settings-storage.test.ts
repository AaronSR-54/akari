import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AkariDB } from '@akari/data';

const holder = vi.hoisted(() => ({ db: null as AkariDB | null }));

vi.mock('@web/components/providers', () => ({
  useData: () => ({ db: holder.db }),
}));

import { useSettingsStorage } from '@web/hooks/screens/use-settings-storage';

let db: AkariDB;

beforeEach(() => {
  db = new AkariDB(`test-settings-${Math.random().toString(36).slice(2)}`);
  holder.db = db;
});

afterEach(async () => {
  await db.delete();
  holder.db = null;
});

describe('almacenamiento de Ajustes', () => {
  it('exporta e importa una copia real de IndexedDB', async () => {
    const { result } = renderHook(() => useSettingsStorage());
    await waitFor(() => expect(result.current.storage).not.toBeNull());

    const json = await act(() => result.current.exportBackupJson());
    expect(() => JSON.parse(json)).not.toThrow();

    const imported = await act(() =>
      result.current.importBackupFile(new File([json], 'copia.json', { type: 'application/json' })),
    );
    expect(imported.imported).toBeGreaterThanOrEqual(0);
  });

  it('carga los datos de ejemplo y resetea la base local', async () => {
    const { result } = renderHook(() => useSettingsStorage());
    await waitFor(() => expect(result.current.storage).not.toBeNull());

    await act(() => result.current.loadDemo());
    expect(await db.accounts.count()).toBeGreaterThan(0);

    await act(() => result.current.reset());
    expect(await db.accounts.count()).toBe(0);
  });
});
