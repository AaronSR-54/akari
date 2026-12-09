'use client';

import type { Recurrence } from '@akari/domain';
import { useData } from '../../components/providers';
import { useLiveQuery } from './live-query';

export function useRecurrences(accountId?: string): Recurrence[] | undefined {
  const { repositories, ready } = useData();
  return useLiveQuery(async () => {
    if (!ready) return undefined;
    const recurrences = await repositories.recurrences.list();
    return accountId
      ? recurrences.filter((recurrence) => recurrence.accountId === accountId)
      : recurrences;
  }, [repositories, ready, accountId]);
}

export function useRecurrenceDetail(id: string) {
  const { repositories, ready } = useData();
  return useLiveQuery(async () => {
    if (!ready) return undefined;
    if (!id) return null;
    const recurrence = await repositories.recurrences.get(id);
    if (!recurrence) return null;
    const [account, movements] = await Promise.all([
      repositories.accounts.get(recurrence.accountId),
      repositories.movements.listByAccount(recurrence.accountId),
    ]);
    return {
      recurrence,
      account,
      movements: movements
        .filter((movement) => movement.recurrenceId === id)
        .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt)),
    };
  }, [repositories, ready, id]);
}
