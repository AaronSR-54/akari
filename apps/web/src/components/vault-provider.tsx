'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import {
  DEFAULT_AUTO_LOCK_MINUTES,
  VaultError,
  countPlaintextRows,
  createVault,
  importDek,
  readVault,
  rewrapPasscode,
  sealDatabase,
  unwrapVaultWithPasscode,
  unwrapVaultWithRecovery,
  updateAutoLock,
  writeVault,
  type VaultRecord,
} from '@akari/data';
import { useData } from './providers';
import { useAutoLock } from '../hooks/use-auto-lock';
import { VaultContext, type VaultStatus } from './vault-context';
import { clearUnlockFailures, registerUnlockFailure, unlockWaitMs } from '../lib/unlock-throttle';

const CHANNEL_NAME = 'akari-vault';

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
  const [plaintextRows, setPlaintextRows] = useState(0);
  const [recoveryKey, setRecoveryKey] = useState<string | null>(null);
  const dekRef = useRef<Uint8Array<ArrayBuffer> | null>(null);
  const pendingRecoveryDek = useRef<Uint8Array<ArrayBuffer> | null>(null);
  const channelRef = useRef<BroadcastChannel | null>(null);

  const lockLocal = useCallback(() => {
    codec.lock();
    dekRef.current = null;
    setRecoveryKey(null);
    setError(null);
    setStatus('locked');
  }, [codec]);

  const load = useCallback(async () => {
    if (demoMode) {
      codec.markPlain();
      setStatus('disabled');
      return;
    }
    const stored = await readVault(db);
    if (stored) {
      setRecord(stored);
      codec.lock();
      dekRef.current = null;
      setStatus('locked');
      return;
    }
    codec.markPlain();
    setPlaintextRows(await countPlaintextRows(db));
    setStatus('setup');
  }, [codec, db, demoMode]);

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

  useEffect(() => {
    if (typeof BroadcastChannel === 'undefined') return;
    const channel = new BroadcastChannel(CHANNEL_NAME);
    channelRef.current = channel;
    channel.onmessage = (event: MessageEvent<{ type?: string }>) => {
      if (event.data?.type === 'lock' || event.data?.type === 'passcode-changed') {
        codec.lock();
        dekRef.current = null;
        setRecoveryKey(null);
        setStatus('locked');
      }
    };
    return () => {
      channel.close();
      channelRef.current = null;
    };
  }, [codec]);

  const createPasscode = useCallback(
    async (passcode: string) => {
      setBusy(true);
      setError(null);
      try {
        const created = await createVault(passcode);
        // El vault se guarda antes de sellar para que la clave nunca se pierda
        // si la escritura de las filas falla a medias: el desbloqueo reintenta.
        await writeVault(db, created.record);
        const key = await importDek(created.dek);
        await sealDatabase(db, key);
        codec.unlock(key);
        dekRef.current = created.dek;
        setRecord(created.record);
        setPlaintextRows(0);
        setRecoveryKey(created.recoveryKey);
        setStatus('unlocked');
      } catch (createError) {
        setError(createError instanceof Error ? createError.message : 'No se ha podido crear la contraseña');
        throw createError;
      } finally {
        setBusy(false);
      }
    },
    [codec, db],
  );

  const confirmRecoveryKey = useCallback(() => {
    setRecoveryKey(null);
  }, []);

  const finishUnlock = useCallback(
    async (raw: Uint8Array<ArrayBuffer>, stored: VaultRecord) => {
      const key = await importDek(raw);
      codec.unlock(key);
      dekRef.current = raw;
      setRecord(stored);
      // Recupera una migración interrumpida antes de mostrar datos.
      if ((await countPlaintextRows(db)) > 0) {
        await sealDatabase(db, key);
        setPlaintextRows(0);
      }
      clearUnlockFailures();
      setError(null);
      setStatus('unlocked');
    },
    [codec, db],
  );

  const unlock = useCallback(
    async (passcode: string) => {
      if (!record) throw new VaultError('locked', 'No hay un espacio cifrado que desbloquear');
      const wait = unlockWaitMs();
      if (wait > 0) {
        const seconds = Math.ceil(wait / 1000);
        setError(`Espera ${seconds} s antes de volver a intentarlo`);
        return;
      }
      setBusy(true);
      setError(null);
      try {
        const raw = await unwrapVaultWithPasscode(record, passcode);
        await finishUnlock(raw, record);
      } catch (unlockError) {
        registerUnlockFailure();
        setError('No se ha podido desbloquear el espacio local');
        throw unlockError;
      } finally {
        setBusy(false);
      }
    },
    [finishUnlock, record],
  );

  const unlockWithRecovery = useCallback(
    async (key: string) => {
      if (!record) throw new VaultError('locked', 'No hay un espacio cifrado que desbloquear');
      setBusy(true);
      setError(null);
      try {
        const raw = await unwrapVaultWithRecovery(record, key);
        pendingRecoveryDek.current = raw;
        setStatus('reset-passcode');
      } catch (unlockError) {
        registerUnlockFailure();
        setError('No se ha podido desbloquear el espacio local');
        throw unlockError;
      } finally {
        setBusy(false);
      }
    },
    [record],
  );

  const setPasscodeAfterRecovery = useCallback(
    async (passcode: string) => {
      const raw = pendingRecoveryDek.current;
      if (!record || !raw) throw new VaultError('locked', 'No hay una recuperación en curso');
      setBusy(true);
      setError(null);
      try {
        const next = await rewrapPasscode(record, raw, passcode);
        await writeVault(db, next);
        pendingRecoveryDek.current = null;
        channelRef.current?.postMessage({ type: 'passcode-changed' });
        await finishUnlock(raw, next);
      } catch (changeError) {
        setError(changeError instanceof Error ? changeError.message : 'No se ha podido cambiar la contraseña');
        throw changeError;
      } finally {
        setBusy(false);
      }
    },
    [db, finishUnlock, record],
  );

  const changePasscode = useCallback(
    async (current: string, next: string) => {
      if (!record || !dekRef.current) throw new VaultError('locked', 'El espacio local está bloqueado');
      setBusy(true);
      setError(null);
      try {
        await unwrapVaultWithPasscode(record, current);
        const updated = await rewrapPasscode(record, dekRef.current, next);
        await writeVault(db, updated);
        setRecord(updated);
        channelRef.current?.postMessage({ type: 'passcode-changed' });
      } catch (changeError) {
        setError(changeError instanceof Error ? changeError.message : 'No se ha podido cambiar la contraseña');
        throw changeError;
      } finally {
        setBusy(false);
      }
    },
    [db, record],
  );

  const setAutoLockMinutes = useCallback(
    async (minutes: number) => {
      if (!record) return;
      const updated = await updateAutoLock(record, minutes);
      await writeVault(db, updated);
      setRecord(updated);
    },
    [db, record],
  );

  const lock = useCallback(() => {
    if (status !== 'unlocked') return;
    lockLocal();
    channelRef.current?.postMessage({ type: 'lock' });
  }, [lockLocal, status]);

  const refresh = useCallback(async () => {
    setError(null);
    await load();
  }, [load]);

  const autoLockMinutes = record?.autoLockMinutes ?? DEFAULT_AUTO_LOCK_MINUTES;

  useAutoLock({
    enabled: status === 'unlocked' && !demoMode,
    minutes: autoLockMinutes,
    onLock: lock,
  });

  return (
    <VaultContext.Provider
      value={{
        status,
        record,
        error,
        busy,
        plaintextRows,
        recoveryKey,
        autoLockMinutes,
        createPasscode,
        confirmRecoveryKey,
        unlock,
        unlockWithRecovery,
        setPasscodeAfterRecovery,
        changePasscode,
        setAutoLockMinutes,
        lock,
        refresh,
      }}
    >
      {children}
    </VaultContext.Provider>
  );
}
