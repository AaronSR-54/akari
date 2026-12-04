'use client';

import { useCallback } from 'react';
import { hasLocalData } from '@akari/data';
import { useData } from '../../components/providers';

/** Comprueba si la base local tiene datos, sin que el componente toque `data`. */
export function useHasLocalData() {
  const { db } = useData();
  return useCallback(() => hasLocalData(db), [db]);
}
