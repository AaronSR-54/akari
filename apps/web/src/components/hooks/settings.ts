'use client';

import type { Settings } from '@akari/domain';
import { useData } from '../providers';
import { useLiveQuery } from './live-query';

export function useSettings(): Settings | undefined {
  const { repositories, ready } = useData();
  return useLiveQuery(async () => {
    if (!ready) return undefined;
    return repositories.settings.get();
  }, [repositories, ready]);
}
