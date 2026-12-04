'use client';

import { getOverview } from '@akari/domain';
import { appTodayKey } from '../../lib/clock';
import { parseDateOnly } from '../../lib/format';
import { useData } from '../../components/providers';
import { useLiveQuery } from './live-query';

export function useOverview() {
  const { repositories, ready } = useData();
  const key = appTodayKey();
  return useLiveQuery(async () => {
    if (!ready) return undefined;
    return getOverview(repositories, parseDateOnly(key));
  }, [repositories, ready, key]);
}
