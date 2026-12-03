'use client';

import type { Movement } from '@akari/domain';
import { useData } from '../../components/providers';
import { useLiveQuery } from './live-query';

export function useMovements(accountId?: string): Movement[] | undefined {
  const { repositories, ready } = useData();
  return useLiveQuery(async () => {
    if (!ready) return undefined;
    return accountId ? repositories.movements.listByAccount(accountId) : repositories.movements.list();
  }, [repositories, ready, accountId]);
}

/** Movimientos ligados a una recurrencia; evita leer la tabla completa. */
export function useRecurrenceMovements(): Movement[] | undefined {
  const { repositories, ready } = useData();
  return useLiveQuery(async () => {
    if (!ready) return undefined;
    return repositories.movements.listRecurrenceLinked();
  }, [repositories, ready]);
}

export function useMovement(id: string): Movement | undefined | null {
  const { repositories, ready } = useData();
  return useLiveQuery(async () => {
    if (!ready) return undefined;
    if (!id) return null;
    return (await repositories.movements.get(id)) ?? null;
  }, [repositories, ready, id]);
}
