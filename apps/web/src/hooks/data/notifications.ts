'use client';

import { useCallback } from 'react';
import { buildNotifications, type AppNotification } from '@akari/domain';
import { appTodayKey } from '../../lib/clock';
import { CURRENT_USER } from '../../lib/current-user';
import { parseDateOnly } from '../../lib/format';
import { useData } from '../../components/providers';
import { useLiveQuery } from './live-query';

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
      currentMemberName: CURRENT_USER.name,
      seenIds: settings.seenNotificationIds,
    });
  }, [repositories, ready, key]);
}

export function useMarkNotificationsSeen() {
  const { repositories } = useData();
  return useCallback(
    async (ids: string[]) => {
      if (ids.length === 0) return;
      const settings = await repositories.settings.get();
      const merged = [...new Set([...(settings.seenNotificationIds ?? []), ...ids])].slice(-100);
      await repositories.settings.update({ seenNotificationIds: merged });
    },
    [repositories],
  );
}
