'use client';

import {
  getGroupSummary,
  type Group,
  type GroupExpense,
  type Transfer,
} from '@akari/domain';
import { useData } from '../../components/providers';
import { useLiveQuery } from './live-query';

export function useGroup(id: string): Group | undefined | null {
  const { repositories, ready } = useData();
  return useLiveQuery(async () => {
    if (!ready) return undefined;
    if (!id) return null;
    return (await repositories.groups.get(id)) ?? null;
  }, [repositories, ready, id]);
}

export function useGroups(): Group[] | undefined {
  const { repositories, ready } = useData();
  return useLiveQuery(async () => {
    if (!ready) return undefined;
    return repositories.groups.list();
  }, [repositories, ready]);
}

export function useGroupExpense(id: string): GroupExpense | undefined | null {
  const { repositories, ready } = useData();
  return useLiveQuery(async () => {
    if (!ready) return undefined;
    if (!id) return null;
    return (await repositories.groupExpenses.get(id)) ?? null;
  }, [repositories, ready, id]);
}

export function useGroupExpenses(groupId: string) {
  const { repositories, ready } = useData();
  return useLiveQuery(async () => {
    if (!ready) return undefined;
    return repositories.groupExpenses.listByGroup(groupId);
  }, [repositories, ready, groupId]);
}

export function useGroupSummary(groupId: string) {
  const { repositories, ready } = useData();
  return useLiveQuery(async () => {
    if (!ready) return undefined;
    return getGroupSummary(repositories, groupId);
  }, [repositories, ready, groupId]);
}

export function useTransfers(groupId?: string): Transfer[] | undefined {
  const { repositories, ready } = useData();
  return useLiveQuery(async () => {
    if (!ready) return undefined;
    return groupId ? repositories.transfers.listByGroup(groupId) : repositories.transfers.list();
  }, [repositories, ready, groupId]);
}
