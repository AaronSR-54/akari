'use client';

import type { Contact } from '@akari/domain';
import { useData } from '../../components/providers';
import { useLiveQuery } from './live-query';

export function useContacts(): Contact[] | undefined {
  const { repositories, ready } = useData();
  return useLiveQuery(async () => {
    if (!ready) return undefined;
    return repositories.contacts.list();
  }, [repositories, ready]);
}
