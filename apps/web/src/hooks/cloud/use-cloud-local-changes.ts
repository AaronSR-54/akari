'use client';

import { useEffect } from 'react';
import type { LocalChangeListener } from '@akari/data';

export function useCloudLocalChanges({
  subscribeLocalChanges,
  refreshCounters,
  scheduleSync,
}: {
  subscribeLocalChanges: (listener: LocalChangeListener) => () => void;
  refreshCounters: () => Promise<void>;
  scheduleSync: () => void;
}) {
  useEffect(
    () =>
      subscribeLocalChanges(() => {
        void refreshCounters();
        scheduleSync();
      }),
    [subscribeLocalChanges, refreshCounters, scheduleSync],
  );
}
