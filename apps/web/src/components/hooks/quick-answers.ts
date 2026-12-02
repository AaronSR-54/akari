'use client';

import { getQuickAnswers } from '@akari/domain';
import { appTodayKey } from '../../lib/clock';
import { parseDateOnly } from '../../lib/format';
import { useData } from '../providers';
import { useLiveQuery } from './live-query';

export function useQuickAnswers() {
  const { repositories, ready } = useData();
  const key = appTodayKey();
  return useLiveQuery(async () => {
    if (!ready) return undefined;
    return getQuickAnswers(repositories, parseDateOnly(key));
  }, [repositories, ready, key]);
}
