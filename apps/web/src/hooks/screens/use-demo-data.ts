'use client';

import { useCallback } from 'react';
import { loadDemoDatabase } from '@akari/data';
import { appNow } from '../../lib/clock';
import { useData } from '../../components/providers';

/** Carga los datos de ejemplo en la base local. */
export function useDemoDataLoader() {
  const { db } = useData();
  return useCallback(() => loadDemoDatabase(db, appNow()), [db]);
}
