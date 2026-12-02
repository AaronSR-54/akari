'use client';

import { useState } from 'react';
import type { StatsPeriod } from '@akari/domain';
import { useCarousel } from '../../lib/use-carousel';
import { STATS_VIEW_COUNT, statsViewTitle } from '../../lib/stats';

/** Estado del panel de estadísticas: periodo activo y carrusel de vistas. */
export function useStatsPanel() {
  const [period, setPeriod] = useState<StatsPeriod>('month');
  const carousel = useCarousel(STATS_VIEW_COUNT);

  return {
    period,
    setPeriod,
    title: statsViewTitle(carousel.index),
    ...carousel,
  };
}
