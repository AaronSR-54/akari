'use client';

import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  countPlaintextRows,
  createDeviceVault,
  importDek,
  isLegacyVault,
  readVault,
  resetDatabase,
  sealDatabase,
  unwrapVaultWithDevice,
  writeVault,
  type VaultRecord,
} from '@akari/data';
import { useData } from '../../components/providers';

export type VaultStatus = 'loading' | 'disabled' | 'unlocked' | 'error';

export type VaultContextValue = {
  status: VaultStatus;
  record: VaultRecord | null;
  error: string | null;
  refresh: () => Promise<void>;
};

export const VaultContext = createContext<VaultContextValue | null>(null);

export function useVaultOptional(): VaultContextValue | null {
  return useContext(VaultContext);
}

export function useVault(): VaultContextValue {
  const context = useVaultOptional();
  if (!context) throw new Error('useVault debe usarse dentro de VaultProvider');
  return context;
}

export function useVaultState({
  ready,
  demoMode,
}: {
  ready: boolean;
  demoMode: boolean;
}): VaultContextValue {
  const { db, codec, error: dataError } = useData();
  const [status, setStatus] = useState<VaultStatus>('loading');
  const [record, setRecord] = useState<VaultRecord | null>(null);
  const [error, setError] = useState<string | null>(null);

  const finishUnlock = useCallback(
    async (raw: Uint8Array<ArrayBuffer>, stored: VaultRecord) => {
      const key = await importDek(raw);
      codec.unlock(key);
      setRecord(stored);
      // Recupera una migración interrumpida antes de mostrar datos.
      if ((await countPlaintextRows(db)) > 0) {
        await sealDatabase(db, key);
      }
      setError(null);
      setStatus('unlocked');
    },
    [codec, db],
  );

  const createVault = useCallback(async () => {
    const created = await createDeviceVault();
    await writeVault(db, created.record);
    const key = await importDek(created.dek);
    await sealDatabase(db, key);
    codec.unlock(key);
    setRecord(created.record);
    setStatus('unlocked');
  }, [codec, db]);

  const load = useCallback(async () => {
    if (demoMode) {
      codec.markPlain();
      setStatus('disabled');
      return;
    }
    const stored = await readVault(db);
    if (!stored) {
      await createVault();
      return;
    }
    if (isLegacyVault(stored)) {
      // Los vaults con contraseña de la versión anterior no se migran: se
      // descarta el espacio local y se empieza de cero. La sesión de Supabase
      // sigue siendo la única puerta y permite volver a bajar los datos.
      await resetDatabase(db);
      await createVault();
      return;
    }
    const raw = await unwrapVaultWithDevice(stored);
    await finishUnlock(raw, stored);
  }, [codec, createVault, db, demoMode, finishUnlock]);

  useEffect(() => {
    // Sin almacenamiento no hay bóveda que abrir: la app muestra su error.
    if (dataError) {
      codec.markPlain();
      setStatus('disabled');
      return;
    }
    if (!ready) return;
    let active = true;
    void load().catch((loadError: unknown) => {
      if (!active) return;
      setError(
        loadError instanceof Error
          ? loadError.message
          : 'No se ha podido abrir el espacio local',
      );
      setStatus('error');
    });
    return () => {
      active = false;
    };
  }, [codec, dataError, load, ready]);

  const refresh = useCallback(async () => {
    setError(null);
    await load();
  }, [load]);

  return { status, record, error, refresh };
}
