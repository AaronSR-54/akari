'use client';

import { useEffect } from 'react';
import type { SyncEngine } from '@akari/data';

export function useCloudPolling({
  engineRef,
  pendingRef,
  timerRef,
  runSync,
  setStatus,
}: {
  engineRef: { current: SyncEngine | null };
  pendingRef: { current: number };
  timerRef: { current: ReturnType<typeof setTimeout> | null };
  runSync: (manual?: boolean) => Promise<void>;
  setStatus: (status: 'offline') => void;
}) {
  useEffect(() => {
    const onFocus = () => {
      if (engineRef.current) void runSync();
    };
    const onOnline = () => {
      if (engineRef.current) void runSync();
    };
    const onOffline = () => {
      if (engineRef.current) setStatus('offline');
    };
    const onVisibility = () => {
      if (!document.hidden) onFocus();
    };
    const interval = setInterval(() => {
      if (engineRef.current && navigator.onLine && pendingRef.current > 0) void runSync();
    }, 60_000);

    window.addEventListener('focus', onFocus);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      window.removeEventListener('focus', onFocus);
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      document.removeEventListener('visibilitychange', onVisibility);
      clearInterval(interval);
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [engineRef, pendingRef, timerRef, runSync, setStatus]);
}
