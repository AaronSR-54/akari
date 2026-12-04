'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  backupToJson,
  decryptBackup,
  encryptBackup,
  exportBackup,
  getStorageStatus,
  importBackup,
  isEncryptedBackup,
  loadDemoDatabase,
  resetDatabase,
  type EncryptedBackup,
} from '@akari/data';
import { appNow } from '../../lib/clock';
import type { StorageStatus } from '../../lib/storage-error';
import { useData } from '../../components/providers';
import { useVault } from '../../components/vault-context';

export type BackupFile =
  | { kind: 'encrypted'; payload: EncryptedBackup }
  | { kind: 'legacy'; payload: unknown };

/** Estado y operaciones de almacenamiento de Ajustes. */
export function useSettingsStorage() {
  const { db, codec } = useData();
  const vault = useVault();
  const [storage, setStorage] = useState<StorageStatus | null>(null);
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => {
    setStorage(await getStorageStatus());
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const exportBackupJson = useCallback(
    async (passcode: string) => {
      const backup = await exportBackup(db, codec);
      const encrypted = await encryptBackup(backup, passcode);
      return backupToJson(encrypted);
    },
    [codec, db],
  );

  const readBackupFile = useCallback(async (file: File): Promise<BackupFile> => {
    const parsed = JSON.parse(await file.text()) as unknown;
    if (isEncryptedBackup(parsed)) return { kind: 'encrypted', payload: parsed };
    return { kind: 'legacy', payload: parsed };
  }, []);

  const importEncrypted = useCallback(
    async (payload: EncryptedBackup, passcode: string) => {
      const backup = await decryptBackup(payload, passcode);
      return importBackup(db, backup, codec);
    },
    [codec, db],
  );

  const importLegacy = useCallback(
    async (payload: unknown) => importBackup(db, payload, codec),
    [codec, db],
  );

  const loadDemo = useCallback(async () => {
    await loadDemoDatabase(db, appNow());
  }, [db]);

  const reset = useCallback(async () => {
    await resetDatabase(db);
    await vault.refresh();
  }, [db, vault]);

  return {
    storage,
    busy,
    setBusy,
    exportBackupJson,
    readBackupFile,
    importEncrypted,
    importLegacy,
    loadDemo,
    reset,
    refresh,
  };
}
