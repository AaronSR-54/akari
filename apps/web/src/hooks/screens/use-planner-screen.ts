'use client';

import { useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  buildPlannerMonth,
  clampPlannerMonth,
  isPlannerMonthInRange,
  payRecurrence,
  plannedMovementMoveId,
  plannerMonthRange,
  registerInstallment,
  settlePlannedMovement,
  shiftPlannerMonth,
  unsettlePlannedMovement,
  type PlannedMovement,
  type PlannerEntry,
} from '@akari/domain';
import { MOBILE_MEDIA_QUERY, useMediaQuery, useToast } from '@akari/ui';
import {
  useAccounts,
  useCategoryColors,
  useInstallments,
  useMovements,
  usePlannedMovements,
  useRecurrences,
  useSettings,
} from '../../hooks';
import { useData } from '../../components/providers';
import { appTodayKey } from '../../lib/clock';
import { CURRENT_USER } from '../../lib/current-user';
import { errorMessage, formatMonthKey } from '../../lib/format';
import {
  buildPlannerCalendarBadges,
  findPlannerSeries,
  groupPlannerEntriesByDay,
  plannerProgress,
  resolvePlannerActiveDay,
  resolvePlannerCurrency,
  selectPlannerDayEntries,
} from '../../lib/planner-screen';

export function usePlannerScreen() {
  const accounts = useAccounts();
  const recurrences = useRecurrences();
  const plans = useInstallments();
  const plannedMovements = usePlannedMovements();
  const movements = useMovements();
  const categoryColors = useCategoryColors();
  const settings = useSettings();
  const { repositories } = useData();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();
  const isMobile = useMediaQuery(MOBILE_MEDIA_QUERY);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [creatingPlanned, setCreatingPlanned] = useState(false);
  const [editingPlanned, setEditingPlanned] = useState<PlannedMovement | null>(null);
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [calendarCurrency, setCalendarCurrency] = useState<string | null>(null);

  const today = appTodayKey();
  const currentMonth = today.slice(0, 7);

  const range = useMemo(
    () =>
      plannerMonthRange({
        today,
        accounts: accounts ?? [],
        recurrences: recurrences ?? [],
        plans: plans ?? [],
        plannedMovements: plannedMovements ?? [],
        movements: movements ?? [],
      }),
    [today, accounts, recurrences, plans, plannedMovements, movements],
  );

  const month = clampPlannerMonth(searchParams.get('mes'), range, today);
  const monthLabel = formatMonthKey(month);
  const monthName = monthLabel.split(' de ')[0] ?? monthLabel;
  const past = month < currentMonth;
  const nextMonth = shiftPlannerMonth(month, 1);
  const canGoPrevious = isPlannerMonthInRange(shiftPlannerMonth(month, -1), range);
  const canGoNext = isPlannerMonthInRange(nextMonth, range);

  const source = useMemo(
    () => ({
      today,
      accounts: accounts ?? [],
      recurrences: recurrences ?? [],
      plans: plans ?? [],
      plannedMovements: plannedMovements ?? [],
      movements: movements ?? [],
    }),
    [today, accounts, recurrences, plans, plannedMovements, movements],
  );

  const planner = useMemo(() => buildPlannerMonth({ ...source, month }), [source, month]);
  const dayGroups = useMemo(() => groupPlannerEntriesByDay(planner.entries), [planner.entries]);
  const nextPlanner = useMemo(
    () => buildPlannerMonth({ ...source, month: nextMonth }),
    [source, nextMonth],
  );

  const activeCurrency = resolvePlannerCurrency({
    planner,
    calendarCurrency,
    primaryCurrency: settings?.primaryCurrency,
  });
  const activeSeries = findPlannerSeries(planner.cashSeries, activeCurrency);

  const { paidCount, pendingCount, percent: progressPercent } = plannerProgress(
    planner.entries,
  );
  const activeDay = resolvePlannerActiveDay({
    month,
    currentMonth,
    today,
    selectedDay,
  });

  const calendarBadges = useMemo(
    () =>
      buildPlannerCalendarBadges({
        entries: planner.entries,
        series: activeSeries,
        month,
        currentMonth,
        today,
        currency: activeCurrency,
      }),
    [planner.entries, activeSeries, month, currentMonth, today, activeCurrency],
  );

  const dayEntries = useMemo(
    () =>
      selectPlannerDayEntries({
        entries: planner.entries,
        currency: activeCurrency,
        activeDay,
        month,
        currentMonth,
        today,
      }),
    [planner.entries, activeDay, month, currentMonth, today, activeCurrency],
  );
  const daySeries = activeSeries?.days.find((day) => day.date === activeDay);
  const minimum = activeSeries?.minimum;
  const isMinimum = Boolean(
    minimum && minimum.date === activeDay && minimum.balanceMinor < 0,
  );

  const nextTotals = nextPlanner.totals.find((total) => total.currency === activeCurrency);
  const nextNet = nextTotals?.netMinor;

  const loading =
    !accounts ||
    !recurrences ||
    !plans ||
    !plannedMovements ||
    !movements ||
    !categoryColors;

  const activeAccounts = (accounts ?? []).filter((account) => !account.archivedAt);
  const empty = planner.entries.length === 0;
  const noPayments =
    (recurrences?.length ?? 0) === 0 &&
    (plans?.length ?? 0) === 0 &&
    (plannedMovements?.length ?? 0) === 0;
  const editingPlannedSettled = editingPlanned
    ? (movements ?? []).some(
        (movement) => movement.id === plannedMovementMoveId(editingPlanned.id),
      )
    : false;

  const findPlanned = (id: string) =>
    (plannedMovements ?? []).find((planned) => planned.id === id) ?? null;

  const goToMonth = (value: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (value === currentMonth) {
      params.delete('mes');
    } else {
      params.set('mes', value);
    }
    const query = params.toString();
    router.replace(query ? `/pagos/planificacion?${query}` : '/pagos/planificacion');
  };

  const markPaid = async (entry: PlannerEntry) => {
    if (busyKey) return;
    setBusyKey(entry.key);
    try {
      if (entry.kind === 'planned') {
        await settlePlannedMovement(repositories, entry.entityId, {
          date: today,
          currentMemberName: CURRENT_USER.name,
        });
      } else if (entry.kind === 'recurrence') {
        await payRecurrence(repositories, entry.entityId, {
          date: today,
          currentMemberName: CURRENT_USER.name,
        });
      } else {
        await registerInstallment(repositories, entry.entityId);
      }
      toast({
        title: entry.type === 'income' ? 'Cobro registrado' : 'Pago registrado',
        description: entry.concept,
        tone: 'success',
      });
    } catch (error) {
      toast({
        title: 'No se ha podido registrar el pago',
        description: errorMessage(error, 'Inténtalo de nuevo.'),
        tone: 'error',
      });
    } finally {
      setBusyKey(null);
    }
  };

  const unmarkPlanned = async (entry: PlannerEntry) => {
    if (busyKey) return;
    setBusyKey(entry.key);
    try {
      await unsettlePlannedMovement(repositories, entry.entityId);
      toast({
        title: 'Partida desmarcada',
        description: entry.concept,
        tone: 'success',
      });
    } catch (error) {
      toast({
        title: 'No se ha podido desmarcar',
        description: errorMessage(error, 'Inténtalo de nuevo.'),
        tone: 'error',
      });
    } finally {
      setBusyKey(null);
    }
  };

  return {
    loading,
    categoryColors: categoryColors ?? {},
    isMobile,
    busyKey,
    creatingPlanned,
    setCreatingPlanned,
    editingPlanned,
    setEditingPlanned,
    selectedDay,
    setSelectedDay,
    calendarCurrency,
    setCalendarCurrency,
    today,
    currentMonth,
    month,
    monthLabel,
    monthName,
    past,
    nextMonth,
    canGoPrevious,
    canGoNext,
    planner,
    dayGroups,
    activeCurrency,
    activeSeries,
    paidCount,
    pendingCount,
    progressPercent,
    activeDay,
    calendarBadges,
    dayEntries,
    daySeries,
    isMinimum,
    nextNet,
    activeAccounts,
    empty,
    noPayments,
    editingPlannedSettled,
    findPlanned,
    goToMonth,
    markPaid,
    unmarkPlanned,
  };
}
