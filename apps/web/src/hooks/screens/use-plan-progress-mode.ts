'use client';

import { useState } from 'react';
import { nextProgressMode, type ProgressMode } from '../../lib/upcoming';

export function usePlanProgressMode(initial: ProgressMode = 'fraction') {
  const [mode, setMode] = useState<ProgressMode>(initial);
  const cycle = () => setMode((current) => nextProgressMode(current));
  return { mode, cycle };
}
