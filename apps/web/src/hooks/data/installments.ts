'use client';

import type { InstallmentPlan } from '@akari/domain';
import { useData } from '../../components/providers';
import { useLiveQuery } from './live-query';

export function useInstallments(accountId?: string): InstallmentPlan[] | undefined {
  const { repositories, ready } = useData();
  return useLiveQuery(async () => {
    if (!ready) return undefined;
    return accountId
      ? repositories.installments.listByAccount(accountId)
      : repositories.installments.list();
  }, [repositories, ready, accountId]);
}

export function useInstallmentDetail(id: string) {
  const { repositories, ready } = useData();
  return useLiveQuery(async () => {
    if (!ready) return undefined;
    if (!id) return null;
    const plan = await repositories.installments.get(id);
    if (!plan) return null;
    const account = await repositories.accounts.get(plan.accountId);
    return { plan, account };
  }, [repositories, ready, id]);
}
