'use client';

import { useRef, useState } from 'react';
import type { InstallmentPlan, Recurrence } from '@akari/domain';
import { appTodayKey } from '../../lib/clock';
import {
  buildUpcomingEntries,
  upcomingCountLabel,
  type UpcomingEntry,
} from '../../lib/upcoming';
import { useCarousel } from '../layout/use-carousel';
import { useFitCount } from '../layout/use-fit-count';
import { useMinWidth } from '../layout/use-min-width';

/** Alto de una fila (ficha de 44 px con dos pisos de 24 px) y su separación. */
const FITTED_ROW_HEIGHT = 76;
/** Pagos completos por página del carrusel móvil. */
const MOBILE_PAGE_SIZE = 2;
/** Pagos completos por página del panel del resumen en escritorio. */
const DASHBOARD_DESKTOP_PAGE_SIZE = 4;

export type UpcomingInstallmentsView = 'list' | 'calendar';

export function useUpcomingInstallments({
  plans,
  recurrences,
  limit,
  mobileLimit,
  fitToHeight,
  hideEmptyOnMobile,
}: {
  plans: InstallmentPlan[];
  recurrences: Recurrence[];
  limit?: number;
  mobileLimit?: number;
  fitToHeight: boolean;
  hideEmptyOnMobile: boolean;
}) {
  const [view, setView] = useState<UpcomingInstallmentsView>('list');
  const isDesktop = useMinWidth('(min-width: 1024px)');
  const listRef = useRef<HTMLDivElement>(null);
  const fitted = useFitCount(listRef, FITTED_ROW_HEIGHT);
  const today = appTodayKey();
  const { entries, totalActive, hasRecurrences } = buildUpcomingEntries(
    plans,
    recurrences,
    today,
  );
  const total = totalActive;

  const base = limit ? Math.min(limit, total) : total;
  const mobileCap = mobileLimit ? Math.min(mobileLimit, base) : base;
  const cap = isDesktop ? base : mobileCap;
  const listed = entries.slice(0, cap);
  // El panel del resumen muestra cuatro pagos por página en escritorio y ajusta
  // su alto a esas cuatro filas; el resto de usos se adaptan al alto disponible.
  const pageSize = isDesktop
    ? fitToHeight
      ? DASHBOARD_DESKTOP_PAGE_SIZE
      : Math.max(fitted, 1)
    : MOBILE_PAGE_SIZE;
  const pages: UpcomingEntry[][] = [];
  for (let offset = 0; offset < listed.length; offset += pageSize) {
    pages.push(listed.slice(offset, offset + pageSize));
  }
  const { index, goTo, onScroll, onKeyDown } = useCarousel(pages.length, listRef);

  const empty = total === 0;
  const hiddenOnMobile = empty && hideEmptyOnMobile;
  const countLabel = upcomingCountLabel(
    totalActive,
    listed.length,
    hasRecurrences,
    limit !== undefined,
  );

  const toggleView = () =>
    setView((current) => (current === 'list' ? 'calendar' : 'list'));

  return {
    view,
    toggleView,
    listRef,
    today,
    total,
    pages,
    index,
    goTo,
    onScroll,
    onKeyDown,
    empty,
    hiddenOnMobile,
    countLabel,
  };
}
