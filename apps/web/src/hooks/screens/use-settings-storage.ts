'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  backupToJson,
  exportBackup,
  getStorageStatus,
  importBackup,
  loadDemoDatabase,
  resetDatabase,
} from '@akari/data';
import { appNow } from '../../lib/clock';
import type { StorageStatus } from '../../lib/storage-error';
import { useData } from '../../components/providers';

/** Estado y operaciones de almacenamiento de Ajustes. */
export function useSettingsStorage() {
  const { db } = useData();
  const [storage, setStorage] = useState<StorageStatus | null>(null);
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => {
    setStorage(await getStorageStatus());
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const exportBackupJson = useCallback(async () => {
    const backup = await exportBackup(db);
    return backupToJson(backup);
  }, [db]);

  const importBackupFile = useCallback(
    async (file: File) => {
      const text = await file.text();
      const parsed = JSON.parse(text) as unknown;
      return importBackup(db, parsed);
    },
    [db],
  );

  const loadDemo = useCallback(async () => {
    await loadDemoDatabase(db, appNow());
  }, [db]);

  const reset = useCallback(async () => {
    await resetDatabase(db);
  }, [db]);

  return {
    storage,
    busy,
    setBusy,
    exportBackupJson,
    importBackupFile,
    loadDemo,
    reset,
    refresh,
  };
}
