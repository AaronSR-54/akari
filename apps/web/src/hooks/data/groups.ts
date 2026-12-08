'use client';

import {
  getGroupSummary,
  type Group,
  type GroupExpense,
  type GroupSummary,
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

/** Resúmenes de todos los grupos en una sola consulta viva, para widgets agregados. */
export function useGroupsOverview(): GroupSummary[] | undefined {
  const { repositories, ready } = useData();
  return useLiveQuery(async () => {
    if (!ready) return undefined;
    const groups = await repositories.groups.list();
    const summaries = await Promise.all(
      groups.map((group) => getGroupSummary(repositories, group.id)),
    );
    return summaries.filter((summary): summary is GroupSummary => summary !== null);
  }, [repositories, ready]);
}

export function useTransfers(groupId?: string): Transfer[] | undefined {
  const { repositories, ready } = useData();
  return useLiveQuery(async () => {
    if (!ready) return undefined;
    return groupId ? repositories.transfers.listByGroup(groupId) : repositories.transfers.list();
  }, [repositories, ready, groupId]);
}
