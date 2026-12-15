'use client';

import { useMemo, useRef, useState } from 'react';
import { appTodayKey } from '../../lib/clock';
import {
  groupMovementsByRecurrence,
  planPaymentEntries,
  recurrencePaymentEntries,
} from '../../lib/payment-entries';
import {
  buildAccountBanks,
  buildAccountNames,
  buildPaymentEntries,
  buildPaymentSchedule,
  calculateMonthlyCommitment,
  filterPaymentEntries,
  groupPaymentsByMonth,
  selectActiveAccounts,
  selectVisiblePlans,
  selectVisibleRecurrences,
  splitPaymentStatuses,
  type PaymentsFilter,
} from '../../lib/payments';
import { paymentDayBadges, type PaymentCalendarEntry } from '../../components/payment-calendar';
import { useAccounts } from '../data/accounts';
import { useCategoryColors } from '../data/categories';
import { useInstallments } from '../data/installments';
import { useRecurrenceMovements } from '../data/movements';
import { useRecurrences } from '../data/recurrences';
import { useSettings } from '../data/settings';
import { useStickyColumn } from '../layout/use-sticky-column';

export function usePaymentsScreen() {
  const accounts = useAccounts();
  const recurrences = useRecurrences();
  const plans = useInstallments();
  const settings = useSettings();
  const movements = useRecurrenceMovements();
  const categoryColors = useCategoryColors();
  const [filter, setFilter] = useState<PaymentsFilter>('all');
  const [accountId, setAccountId] = useState('');
  const [query, setQuery] = useState('');
  const [creatingRecurrence, setCreatingRecurrence] = useState(false);
  const [creatingPlan, setCreatingPlan] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const leftColumnRef = useRef<HTMLDivElement>(null);

  const today = appTodayKey();

  const activeAccounts = useMemo(
    () => (accounts ? selectActiveAccounts(accounts) : []),
    [accounts],
  );
  const activeIds = useMemo(
    () => new Set(activeAccounts.map((account) => account.id)),
    [activeAccounts],
  );
  const scopedIds = useMemo(() => {
    if (!accountId) return activeIds;
    return activeIds.has(accountId) ? new Set([accountId]) : activeIds;
  }, [activeIds, accountId]);
  const accountNames = useMemo(() => buildAccountNames(accounts ?? []), [accounts]);
  const accountBanks = useMemo(() => buildAccountBanks(accounts ?? []), [accounts]);

  const visibleRecurrences = useMemo(
    () => (recurrences ? selectVisibleRecurrences(recurrences, scopedIds) : []),
    [recurrences, scopedIds],
  );
  const visiblePlans = useMemo(
    () => (plans ? selectVisiblePlans(plans, scopedIds) : []),
    [plans, scopedIds],
  );

  const entries = useMemo(
    () =>
      buildPaymentEntries({
        recurrences: visibleRecurrences,
        plans: visiblePlans,
        accountNames,
        accountBanks,
        today,
      }),
    [visibleRecurrences, visiblePlans, accountNames, accountBanks, today],
  );

  const filtered = useMemo(
    () => filterPaymentEntries(entries, filter, query),
    [entries, filter, query],
  );

  const movementsByRecurrence = useMemo(
    () => groupMovementsByRecurrence(movements ?? []),
    [movements],
  );

  const calendarEntries = useMemo<PaymentCalendarEntry[]>(() => {
    const list: PaymentCalendarEntry[] = [];
    if (filter !== 'installments') {
      for (const recurrence of visibleRecurrences) {
        list.push(
          ...recurrencePaymentEntries(
            recurrence,
            movementsByRecurrence.get(recurrence.id) ?? [],
            today,
          ),
        );
      }
    }
    if (filter !== 'recurrences') {
      for (const plan of visiblePlans) {
        list.push(...planPaymentEntries(plan, today, { includeUnpaid: !plan.finishedAt }));
      }
    }
    return list;
  }, [filter, visibleRecurrences, visiblePlans, movementsByRecurrence, today]);
  const calendarBadges = useMemo(() => paymentDayBadges(calendarEntries), [calendarEntries]);

  const monthly = useMemo(
    () => calculateMonthlyCommitment(filtered, visibleRecurrences),
    [filtered, visibleRecurrences],
  );

  const scheduleEntries = useMemo(
    () =>
      filterPaymentEntries(
        buildPaymentSchedule({
          recurrences: visibleRecurrences,
          plans: visiblePlans,
          accountNames,
          accountBanks,
          today,
          filter,
        }),
        'all',
        query,
      ),
    [visibleRecurrences, visiblePlans, accountNames, accountBanks, today, filter, query],
  );

  const monthGroups = useMemo(() => groupPaymentsByMonth(scheduleEntries), [scheduleEntries]);

  const { paused: pausedEntries, completed: completedEntries, finished: finishedEntries } =
    useMemo(() => splitPaymentStatuses(filtered), [filtered]);

  useStickyColumn(leftColumnRef, [accounts, plans, recurrences]);

  return {
    loading: !accounts || !recurrences || !plans,
    settings,
    activeAccounts,
    filter,
    setFilter,
    accountId,
    setAccountId,
    query,
    setQuery,
    creatingRecurrence,
    setCreatingRecurrence,
    creatingPlan,
    setCreatingPlan,
    filtersOpen,
    setFiltersOpen,
    leftColumnRef,
    calendarBadges,
    entries,
    monthly,
    monthGroups,
    pausedEntries,
    completedEntries,
    finishedEntries,
    empty: filtered.length === 0,
    today,
    categoryColors,
  };
}
