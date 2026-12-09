'use client';

import { useCallback } from 'react';
import { buildNotifications, type AppNotification } from '@akari/domain';
import { appTodayKey } from '../../lib/clock';
import { currentUserName } from '../../lib/current-user';
import { parseDateOnly } from '../../lib/format';
import { useData } from '../../components/providers';
import { useLiveQuery } from './live-query';

const SEEN_LIMIT = 100;
const DISMISSED_LIMIT = 200;

/** Une identificadores sin duplicados y conserva los más recientes hasta el límite. */
export function mergeRecentNotificationIds(
  existing: string[] | undefined,
  incoming: string[],
  limit: number,
): string[] {
  return [...new Set([...(existing ?? []), ...incoming])].slice(-limit);
}

export function useNotifications(): AppNotification[] | undefined {
  const { repositories, ready } = useData();
  const key = appTodayKey();
  return useLiveQuery(async () => {
    if (!ready) return undefined;
    const [accounts, movements, recurrences, installments, groups, groupExpenses, transfers, settings] =
      await Promise.all([
        repositories.accounts.list(),
        repositories.movements.list(),
        repositories.recurrences.list(),
        repositories.installments.list(),
        repositories.groups.list(),
        repositories.groupExpenses.list(),
        repositories.transfers.list(),
        repositories.settings.get(),
      ]);
    return buildNotifications({
      accounts,
      movements,
      recurrences,
      installments,
      groups,
      groupExpenses,
      transfers,
      today: parseDateOnly(key),
      currentMemberName: currentUserName(settings),
      seenIds: settings.seenNotificationIds,
      dismissedIds: settings.dismissedNotificationIds,
    });
  }, [repositories, ready, key]);
}

export function useMarkNotificationsSeen() {
  const { repositories } = useData();
  return useCallback(
    async (ids: string[]) => {
      if (ids.length === 0) return;
      const settings = await repositories.settings.get();
      const merged = mergeRecentNotificationIds(settings.seenNotificationIds, ids, SEEN_LIMIT);
      await repositories.settings.update({ seenNotificationIds: merged });
    },
    [repositories],
  );
}

/** Descarta los avisos indicados y los marca como vistos para vaciar la campana. */
export function useClearNotifications() {
  const { repositories } = useData();
  return useCallback(
    async (ids: string[]) => {
      if (ids.length === 0) return;
      const settings = await repositories.settings.get();
      await repositories.settings.update({
        dismissedNotificationIds: mergeRecentNotificationIds(
          settings.dismissedNotificationIds,
          ids,
          DISMISSED_LIMIT,
        ),
        seenNotificationIds: mergeRecentNotificationIds(
          settings.seenNotificationIds,
          ids,
          SEEN_LIMIT,
        ),
      });
    },
    [repositories],
  );
}
