'use client';

import type { PlannedMovement } from '@akari/domain';
import { useData } from '../../components/providers';
import { useLiveQuery } from './live-query';

export function usePlannedMovements(accountId?: string): PlannedMovement[] | undefined {
  const { repositories, ready } = useData();
  return useLiveQuery(async () => {
    if (!ready) return undefined;
    return accountId
      ? repositories.plannedMovements.listByAccount(accountId)
      : repositories.plannedMovements.list();
  }, [repositories, ready, accountId]);
}
