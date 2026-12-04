'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  countPendingChanges,
  getLastSyncedAt,
  getSyncOwner,
  hasLocalData,
  type AkariDB,
} from '@akari/data';

export function useCloudCounters({ db, ready }: { db: AkariDB; ready: boolean }) {
  const [pendingChanges, setPendingChanges] = useState(0);
  const [localData, setLocalData] = useState(false);
  const [unlinkedLocalData, setUnlinkedLocalData] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const pendingRef = useRef(0);

  const refreshCounters = useCallback(async () => {
    if (!ready) return;
    const [pending, hasData, owner, last] = await Promise.all([
      countPendingChanges(db),
      hasLocalData(db),
      getSyncOwner(db),
      getLastSyncedAt(db),
    ]);
    pendingRef.current = pending;
    setPendingChanges(pending);
    setLocalData(hasData);
    setUnlinkedLocalData(hasData && owner === null);
    setLastSyncedAt(last);
  }, [db, ready]);

  useEffect(() => {
    void refreshCounters();
  }, [refreshCounters]);

  return {
    pendingChanges,
    localData,
    unlinkedLocalData,
    lastSyncedAt,
    pendingRef,
    refreshCounters,
  };
}
