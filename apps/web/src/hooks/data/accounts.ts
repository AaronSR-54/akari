'use client';

import { projectMonthEnd, type Account } from '@akari/domain';
import { appTodayKey } from '../../lib/clock';
import { parseDateOnly } from '../../lib/format';
import { useData } from '../../components/providers';
import { useLiveQuery } from './live-query';

export function useAccounts(): Account[] | undefined {
  const { repositories, ready } = useData();
  return useLiveQuery(async () => {
    if (!ready) return undefined;
    return repositories.accounts.list();
  }, [repositories, ready]);
}

export function useAccount(id: string): Account | undefined | null {
  const { repositories, ready } = useData();
  return useLiveQuery(async () => {
    if (!ready) return undefined;
    if (!id) return null;
    return (await repositories.accounts.get(id)) ?? null;
  }, [repositories, ready, id]);
}

export function useAccountSummary(accountId: string) {
  const { repositories, ready } = useData();
  const key = appTodayKey();
  return useLiveQuery(async () => {
    if (!ready) return undefined;
    const [account, movements, recurrences, plans] = await Promise.all([
      repositories.accounts.get(accountId),
      repositories.movements.listByAccount(accountId),
      repositories.recurrences.list(),
      repositories.installments.listByAccount(accountId),
    ]);
    if (!account) return null;
    return {
      account,
      movements,
      recurrences: recurrences.filter((recurrence) => recurrence.accountId === accountId),
      plans,
      projected: projectMonthEnd(
        account,
        movements,
        recurrences,
        plans,
        parseDateOnly(key),
      ),
    };
  }, [repositories, ready, accountId, key]);
}
