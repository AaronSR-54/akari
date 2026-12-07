'use client';

import { useCallback, useEffect, useState, type ReactNode } from 'react';
import {
  VaultError,
  countPlaintextRows,
  createDeviceVault,
  importDek,
  isLegacyVault,
  migrateVaultToDevice,
  readVault,
  sealDatabase,
  unwrapVaultWithDevice,
  unwrapVaultWithPasscode,
  unwrapVaultWithRecovery,
  writeVault,
  type VaultRecord,
} from '@akari/data';
import { useData } from './providers';
import { VaultContext, type VaultStatus } from './vault-context';
import { clearUnlockFailures, registerUnlockFailure, unlockWaitMs } from '../lib/unlock-throttle';

type VaultProviderProps = {
  ready: boolean;
  demoMode: boolean;
  children: ReactNode;
};

export function VaultProvider({ ready, demoMode, children }: VaultProviderProps) {
  const { db, codec, error: dataError } = useData();
  const [status, setStatus] = useState<VaultStatus>('loading');
  const [record, setRecord] = useState<VaultRecord | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const finishUnlock = useCallback(
    async (raw: Uint8Array<ArrayBuffer>, stored: VaultRecord) => {
      const key = await importDek(raw);
      codec.unlock(key);
      setRecord(stored);
      // Recupera una migración interrumpida antes de mostrar datos.
      if ((await countPlaintextRows(db)) > 0) {
        await sealDatabase(db, key);
      }
      clearUnlockFailures();
      setError(null);
      setStatus('unlocked');
    },
    [codec, db],
  );

  const load = useCallback(async () => {
    if (demoMode) {
      codec.markPlain();
      setStatus('disabled');
      return;
    }
    const stored = await readVault(db);
    if (stored && isLegacyVault(stored)) {
      setRecord(stored);
      codec.lock();
      setStatus('migrate');
      return;
    }
    if (stored) {
      // El vault se abre solo: la clave de dispositivo vive en IndexedDB.
      const raw = await unwrapVaultWithDevice(stored);
      await finishUnlock(raw, stored);
      return;
    }
    // Primera apertura: se crea el espacio sin pedir ninguna clave.
    const created = await createDeviceVault();
    await writeVault(db, created.record);
    const key = await importDek(created.dek);
    await sealDatabase(db, key);
    codec.unlock(key);
    setRecord(created.record);
    setStatus('unlocked');
  }, [codec, db, demoMode, finishUnlock]);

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
      setError(loadError instanceof Error ? loadError.message : 'No se ha podido abrir el espacio local');
      setStatus('error');
    });
    return () => {
      active = false;
    };
  }, [codec, dataError, load, ready]);

  const waitForRetry = useCallback(() => {
    const wait = unlockWaitMs();
    if (wait <= 0) return false;
    setError(`Espera ${Math.ceil(wait / 1000)} s antes de volver a intentarlo`);
    return true;
  }, []);

  const migrate = useCallback(
    async (raw: Uint8Array<ArrayBuffer>, stored: VaultRecord) => {
      if (!isLegacyVault(stored)) {
        await finishUnlock(raw, stored);
        return;
      }
      const next = await migrateVaultToDevice(stored, raw);
      await writeVault(db, next);
      await finishUnlock(raw, next);
    },
    [db, finishUnlock],
  );

  const unlock = useCallback(
    async (passcode: string) => {
      if (!record || !isLegacyVault(record)) {
        throw new VaultError('locked', 'No hay un espacio cifrado que migrar');
      }
      if (waitForRetry()) return;
      setBusy(true);
      setError(null);
      try {
        const raw = await unwrapVaultWithPasscode(record, passcode);
        await migrate(raw, record);
      } catch (unlockError) {
        registerUnlockFailure();
        setError('No se ha podido desbloquear el espacio local');
        throw unlockError;
      } finally {
        setBusy(false);
      }
    },
    [migrate, record, waitForRetry],
  );

  const unlockWithRecovery = useCallback(
    async (recoveryKey: string) => {
      if (!record || !isLegacyVault(record)) {
        throw new VaultError('locked', 'No hay un espacio cifrado que migrar');
      }
      if (waitForRetry()) return;
      setBusy(true);
      setError(null);
      try {
        const raw = await unwrapVaultWithRecovery(record, recoveryKey);
        await migrate(raw, record);
      } catch (unlockError) {
        registerUnlockFailure();
        setError('No se ha podido desbloquear el espacio local');
        throw unlockError;
      } finally {
        setBusy(false);
      }
    },
    [migrate, record, waitForRetry],
  );

  const refresh = useCallback(async () => {
    setError(null);
    await load();
  }, [load]);

  return (
    <VaultContext.Provider value={{ status, record, error, busy, unlock, unlockWithRecovery, refresh }}>
      {children}
    </VaultContext.Provider>
  );
}
