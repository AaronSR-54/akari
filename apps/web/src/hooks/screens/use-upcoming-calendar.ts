'use client';

import { useMemo, useState } from 'react';
import type { InstallmentPlan, Recurrence } from '@akari/domain';
import { paymentDayBadges } from '../../lib/payment-calendar';
import { buildUpcomingEntries, buildUpcomingMonthEntries } from '../../lib/upcoming';

export function useUpcomingCalendar({
  plans,
  recurrences,
  today,
}: {
  plans: InstallmentPlan[];
  recurrences: Recurrence[];
  today: string;
}) {
  const currentMonth = today.slice(0, 7);
  const [month, setMonth] = useState(currentMonth);
  const [selected, setSelected] = useState<string | null>(null);

  const monthEntries = useMemo(
    () => buildUpcomingMonthEntries(plans, recurrences, month, today),
    [plans, recurrences, month, today],
  );
  const badges = useMemo(
    () => paymentDayBadges(monthEntries, { hideCurrency: true }),
    [monthEntries],
  );
  const upcoming = useMemo(
    () => buildUpcomingEntries(plans, recurrences, today).entries,
    [plans, recurrences, today],
  );

  const next = upcoming[0] ?? null;
  const after = upcoming.slice(1, 3);
  const dayEntries = selected
    ? monthEntries.filter((entry) => entry.date === selected)
    : [];

  const changeMonth = (nextMonth: string) => {
    setMonth(nextMonth < currentMonth ? currentMonth : nextMonth);
    setSelected(null);
  };

  const selectDay = (date: string) => {
    setSelected((current) => (current === date ? null : date));
  };

  return {
    month,
    selected,
    badges,
    next,
    after,
    dayEntries,
    changeMonth,
    selectDay,
    clearSelection: () => setSelected(null),
  };
}
