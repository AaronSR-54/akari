'use client';

import { useEffect, useMemo, useRef } from 'react';
import type { CalendarDayBadge } from '@akari/ui';
import { buildPaymentsWeekView } from '../../lib/payments-week-strip';

export function usePaymentsWeekStrip({
  date,
  todayKey,
  badges,
}: {
  date: string;
  todayKey: string;
  badges: Record<string, CalendarDayBadge>;
}) {
  const view = useMemo(
    () => buildPaymentsWeekView({ date, todayKey, badges }),
    [date, todayKey, badges],
  );
  const previousWeek = useRef(view.weekStartKey);
  const direction =
    view.weekStartKey === previousWeek.current
      ? null
      : view.weekStartKey > previousWeek.current
        ? 'next'
        : 'prev';

  useEffect(() => {
    previousWeek.current = view.weekStartKey;
  }, [view.weekStartKey]);

  return { ...view, direction };
}
