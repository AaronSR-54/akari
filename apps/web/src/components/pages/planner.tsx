'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useMemo, useState } from 'react';
import {
  buildPlannerMonth,
  clampPlannerMonth,
  formatMinor,
  isPlannerMonthInRange,
  payRecurrence,
  plannedMovementMoveId,
  plannerMonthRange,
  plannerTotals,
  registerInstallment,
  settlePlannedMovement,
  shiftPlannerMonth,
  unsettlePlannedMovement,
  type PlannedMovement,
  type PlannerEntry,
} from '@akari/domain';
import {
  Amount,
  Badge,
  Button,
  Calendar,
  CalendarPanel,
  Card,
  CategoryDot,
  DetailColumns,
  Icon,
  IconButton,
  IconChevronLeft,
  MOBILE_MEDIA_QUERY,
  SlidingTabs,
  StatePage,
  cn,
  useMediaQuery,
  useToast,
  type CalendarDayBadge,
} from '@akari/ui';
import {
  useAccounts,
  useCategoryColors,
  useInstallments,
  useMovements,
  usePlannedMovements,
  useRecurrences,
  useSettings,
} from '../../hooks';
import { useData } from '../providers';
import { ActionLink } from '../action-link';
import { PageLoader } from '../page-loader';
import { PaymentsWeekStrip } from '../payments-week-strip';
import { TickerNumber } from '../ticker-number';
import { PlannedMovementDialog } from '../planned-movement-dialog';
import { appTodayKey } from '../../lib/clock';
import { CURRENT_USER } from '../../lib/current-user';
import { errorMessage, formatMonthKey, formatShortDate } from '../../lib/format';

function plannerStatusLabel(entry: PlannerEntry): string {
  if (entry.status === 'paid') return entry.type === 'income' ? 'Cobrado' : 'Pagado';
  if (entry.status === 'overdue') return entry.type === 'income' ? 'Sin cobrar' : 'Vencido';
  return 'Pendiente';
}

/** Importe corto para la etiqueta del calendario: sin divisa ni decimales. */
function compactMinor(minor: number): string {
  const formatted = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 0 }).format(
    Math.abs(minor) / 100,
  );
  if (minor < 0) return `−${formatted}`;
  if (minor > 0) return `+${formatted}`;
  return formatted;
}

function monthTitle(month: string): string {
  const label = formatMonthKey(month);
  return label.charAt(0).toUpperCase() + label.slice(1);
}

function shortMonth(month: string): string {
  const name = formatMonthKey(month).split(' de ')[0] ?? month;
  return name.charAt(0).toUpperCase() + name.slice(1);
}

/** Cabecera de un día del plan: «Hoy · 9 dic» o «10 dic». */
function daySectionLabel(date: string, today: string): string {
  const label = formatShortDate(date);
  return date === today ? `Hoy · ${label}` : label;
}

export function PlannerScreen() {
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
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [creatingPlanned, setCreatingPlanned] = useState(false);
  const [editingPlanned, setEditingPlanned] = useState<PlannedMovement | null>(null);
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [calendarCurrency, setCalendarCurrency] = useState<string | null>(null);
  const [breakdownOpen, setBreakdownOpen] = useState(false);
  const isMobile = useMediaQuery(MOBILE_MEDIA_QUERY);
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

  const planner = useMemo(
    () => buildPlannerMonth({ ...source, month }),
    [source, month],
  );

  // Secciones por día, como los meses de Pagos: cabecera con recuento y neto.
  const dayGroups = useMemo(() => {
    const groups = new Map<string, PlannerEntry[]>();
    for (const entry of planner.entries) {
      const entries = groups.get(entry.date);
      if (entries) entries.push(entry);
      else groups.set(entry.date, [entry]);
    }
    return [...groups.entries()].map(([date, entries]) => ({
      date,
      entries,
      totals: plannerTotals(entries),
    }));
  }, [planner.entries]);

  const nextPlanner = useMemo(
    () => buildPlannerMonth({ ...source, month: nextMonth }),
    [source, nextMonth],
  );

  const cashCurrencies = planner.cash.map((cash) => cash.currency);
  const fallbackCurrency =
    cashCurrencies[0] ?? planner.totals[0]?.currency ?? settings?.primaryCurrency ?? 'EUR';
  const activeCurrency =
    calendarCurrency && cashCurrencies.includes(calendarCurrency)
      ? calendarCurrency
      : fallbackCurrency;
  const activeSeries = planner.cashSeries.find((series) => series.currency === activeCurrency);

  const paidCount = planner.entries.filter((entry) => entry.status === 'paid').length;
  const pendingCount = planner.entries.length - paidCount;
  const progressPercent =
    planner.entries.length === 0 ? 0 : Math.round((paidCount / planner.entries.length) * 100);

  const defaultDay = month === currentMonth ? today : `${month}-01`;
  const activeDay =
    selectedDay && selectedDay.startsWith(month) ? selectedDay : defaultDay;

  const calendarBadges = useMemo(() => {
    const badges: Record<string, CalendarDayBadge> = {};
    const pendingByDate = new Map<string, PlannerEntry[]>();

    for (const entry of planner.entries) {
      if (entry.status === 'paid' || entry.currency !== activeCurrency) continue;
      const date =
        month === currentMonth && entry.date < today ? today : entry.date;
      pendingByDate.set(date, [...(pendingByDate.get(date) ?? []), entry]);
    }

    for (const [date, entries] of pendingByDate) {
      const day = activeSeries?.days.find((value) => value.date === date);
      const incomes = entries
        .filter((entry) => entry.type === 'income')
        .reduce((sum, entry) => sum + entry.amountMinor, 0);
      const expenses = entries
        .filter((entry) => entry.type !== 'income')
        .reduce((sum, entry) => sum + entry.amountMinor, 0);
      const tone = day?.negative ? 'danger' : incomes > 0 ? 'positive' : 'accent';
      const label = day?.negative
        ? compactMinor(day.balanceMinor)
        : compactMinor(incomes - expenses);
      const details = entries.map((entry) => ({
        id: entry.key,
        label: entry.concept,
        value: formatMinor(entry.amountMinor, entry.currency),
      }));
      if (day) {
        details.push({
          id: `${date}-balance`,
          label: 'Saldo',
          value: formatMinor(day.balanceMinor, activeCurrency),
        });
      }
      badges[date] = { label, tone, details };
    }

    for (const day of activeSeries?.days ?? []) {
      if (!day.negative || badges[day.date]) continue;
      badges[day.date] = {
        label: compactMinor(day.balanceMinor),
        tone: 'danger',
        details: [
          {
            id: `${day.date}-balance`,
            label: 'Saldo',
            value: formatMinor(day.balanceMinor, activeCurrency),
          },
        ],
      };
    }

    return badges;
  }, [planner.entries, activeSeries, month, currentMonth, today, activeCurrency]);

  const dayEntries = useMemo(
    () =>
      planner.entries.filter((entry) => {
        if (entry.currency !== activeCurrency) return false;
        const date =
          entry.status !== 'paid' && month === currentMonth && entry.date < today
            ? today
            : entry.date;
        return date === activeDay;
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

  if (
    !accounts ||
    !recurrences ||
    !plans ||
    !plannedMovements ||
    !movements ||
    !categoryColors
  ) {
    return <PageLoader />;
  }

  const activeAccounts = accounts.filter((account) => !account.archivedAt);
  const empty = planner.entries.length === 0;
  const noPayments =
    recurrences.length === 0 && plans.length === 0 && plannedMovements.length === 0;
  const monthLabel = formatMonthKey(month);
  const monthName = monthLabel.split(' de ')[0] ?? monthLabel;
  const editingPlannedSettled = editingPlanned
    ? movements.some((movement) => movement.id === plannedMovementMoveId(editingPlanned.id))
    : false;
  const findPlanned = (id: string) =>
    plannedMovements.find((planned) => planned.id === id) ?? null;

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

  return (
    <>
      <DetailColumns
        className="lg:items-start"
        asideClassName="lg:self-stretch"
        mainClassName="lg:flex lg:flex-col lg:self-stretch"
        aside={
          <div
            data-plan-aside
            className="flex flex-col gap-4 self-start lg:sticky lg:top-0 lg:overscroll-contain"
          >
            <div data-hero="planner" className="flex flex-col gap-4">
              {past ? (
                planner.totals.length === 0 ? (
                  <p className="text-ui-11 text-text-secondary">Sin pagos previstos.</p>
                ) : (
                  planner.totals.map((total) => (
                    <div
                      key={total.currency}
                      data-planner-currency={total.currency}
                      className="flex flex-col gap-1"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-ui-9-strong uppercase tracking-overline text-text-secondary">
                          Resultado · {monthName}
                        </span>
                        <Badge tone="neutral">Cerrado</Badge>
                      </div>
                      <TickerNumber
                        value={total.netMinor}
                        format={(minor) =>
                          formatMinor(minor, total.currency, { signed: true })
                        }
                        className="font-tabular text-ui-40-bold-tight text-text-primary xl:text-ui-52-bold-tight"
                      />
                      <p className="text-ui-10 text-text-secondary">
                        Ingresos{' '}
                        {formatMinor(total.incomesMinor, total.currency, { signed: true })} ·
                        Gastos {formatMinor(-total.expensesMinor, total.currency)}
                      </p>
                    </div>
                  ))
                )
              ) : planner.cash.length === 0 ? (
                <p className="text-ui-11 text-text-secondary">Sin movimientos previstos.</p>
              ) : (
                planner.cash.map((cash) => {
                  const series = planner.cashSeries.find(
                    (value) => value.currency === cash.currency,
                  );
                  const min = series?.minimum;
                  const negative = cash.balanceAfterMinor < 0;
                  return (
                    <div
                      key={cash.currency}
                      data-planner-currency={cash.currency}
                      data-planner-cash={cash.currency}
                      className="flex flex-col gap-1"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-ui-9-strong uppercase tracking-overline text-text-secondary">
                          Cierre previsto · {monthName}
                        </span>
                        <Badge tone={negative ? 'negative' : 'positive'}>
                          {negative ? 'Te falta' : 'Te quedan'}
                        </Badge>
                      </div>
                      <TickerNumber
                        value={Math.abs(cash.balanceAfterMinor)}
                        format={(minor) => formatMinor(minor, cash.currency)}
                        className="font-tabular text-ui-40-bold-tight text-text-primary xl:text-ui-52-bold-tight"
                      />
                      {min && min.balanceMinor < 0 ? (
                        <div className="flex items-center justify-between gap-3 text-ui-10 font-semibold text-status-danger-text">
                          <span className="inline-flex items-center gap-1.5">
                            <Icon name="warning" size={16} />
                            Punto más bajo · {formatShortDate(min.date)}
                          </span>
                          <span className="font-tabular">
                            {formatMinor(min.balanceMinor, cash.currency)}
                          </span>
                        </div>
                      ) : null}
                    </div>
                  );
                })
              )}
            </div>

            <div className="rounded-xl bg-surface-sunken">
              <button
                type="button"
                aria-expanded={breakdownOpen}
                aria-controls="planner-breakdown"
                onClick={() => setBreakdownOpen((open) => !open)}
                className="flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left text-ui-10-strong text-text-secondary transition-colors hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              >
                <span>{breakdownOpen ? 'Ocultar desglose' : 'Desglose de la caja'}</span>
                <IconChevronLeft
                  size={16}
                  className={cn(
                    'shrink-0 transition-transform duration-150',
                    breakdownOpen ? 'rotate-90' : '-rotate-90',
                  )}
                />
              </button>
              {breakdownOpen ? (
                <div
                  id="planner-breakdown"
                  className="border-t border-border-subtle px-3 pb-2.5 pt-2"
                >
                  {past ? (
                    planner.totals.length === 0 ? (
                      <p className="text-ui-10 text-text-secondary">Sin movimientos.</p>
                    ) : (
                      planner.totals.map((total) => (
                        <div key={total.currency} className="flex flex-col gap-0.5 py-1">
                          {planner.totals.length > 1 ? (
                            <span className="text-ui-8-strong uppercase tracking-overline text-text-tertiary">
                              {total.currency}
                            </span>
                          ) : null}
                          <div className="flex items-baseline justify-between gap-3 text-ui-10">
                            <span className="text-text-secondary">Ingresos</span>
                            <span className="font-tabular font-semibold text-status-positive-text">
                              {formatMinor(total.incomesMinor, total.currency, { signed: true })}
                            </span>
                          </div>
                          <div className="flex items-baseline justify-between gap-3 text-ui-10">
                            <span className="text-text-secondary">Gastos</span>
                            <span className="font-tabular font-semibold">
                              {formatMinor(-total.expensesMinor, total.currency)}
                            </span>
                          </div>
                        </div>
                      ))
                    )
                  ) : (
                    planner.cash.map((cash) => (
                      <div key={cash.currency} className="flex flex-col gap-0.5 py-1">
                        {planner.cash.length > 1 ? (
                          <span className="text-ui-8-strong uppercase tracking-overline text-text-tertiary">
                            {cash.currency}
                          </span>
                        ) : null}
                        <div className="flex items-baseline justify-between gap-3 text-ui-10">
                          <span className="text-text-secondary">Saldo hoy</span>
                          <span className="font-tabular font-semibold">
                            {formatMinor(cash.previousBalanceMinor, cash.currency)}
                          </span>
                        </div>
                        <div className="flex items-baseline justify-between gap-3 text-ui-10">
                          <span className="text-text-secondary">Cobros pendientes</span>
                          <span className="font-tabular font-semibold text-status-positive-text">
                            {formatMinor(cash.pendingIncomesMinor, cash.currency, {
                              signed: true,
                            })}
                          </span>
                        </div>
                        <div className="flex items-baseline justify-between gap-3 text-ui-10">
                          <span className="text-text-secondary">Pagos pendientes</span>
                          <span className="font-tabular font-semibold">
                            {formatMinor(-cash.pendingExpensesMinor, cash.currency)}
                          </span>
                        </div>
                        {cash.incomeReceivedMinor > 0 ? (
                          <div className="flex items-baseline justify-between gap-3 text-ui-10">
                            <span className="text-text-secondary">Ya cobrado</span>
                            <span className="font-tabular font-semibold text-status-positive-text">
                              {formatMinor(cash.incomeReceivedMinor, cash.currency)}
                            </span>
                          </div>
                        ) : null}
                      </div>
                    ))
                  )}
                  <p className="mt-1 text-ui-8 text-text-tertiary">
                    Cuentas incluidas · sin convertir divisas
                  </p>
                </div>
              ) : null}
            </div>

            <Card padding="sm" className="flex flex-col gap-2.5">
              {!past ? (
                <Button
                  variant="secondary"
                  size="sm"
                  className="w-full"
                  icon={<Icon name="add" size={16} />}
                  onClick={() => setCreatingPlanned(true)}
                >
                  Añadir partida
                </Button>
              ) : null}

              {planner.cash.length > 1 ? (
                <SlidingTabs
                  ariaLabel="Divisa del calendario"
                  options={planner.cash.map((cash) => ({
                    value: cash.currency,
                    label: cash.currency,
                  }))}
                  value={activeCurrency}
                  onChange={setCalendarCurrency}
                  size="sm"
                  className="w-full"
                />
              ) : null}

              <CalendarPanel>
                {isMobile ? (
                  <div className="flex flex-col gap-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-ui-9-strong uppercase tracking-overline text-text-secondary">
                        {monthTitle(month)}
                      </span>
                      <div className="flex items-center gap-1">
                        <IconButton
                          aria-label="Mes anterior"
                          icon={<IconChevronLeft size={18} />}
                          disabled={!canGoPrevious}
                          onClick={() => goToMonth(shiftPlannerMonth(month, -1))}
                        />
                        <IconButton
                          aria-label="Mes siguiente"
                          icon={<IconChevronLeft size={18} className="rotate-180" />}
                          disabled={!canGoNext}
                          onClick={() => goToMonth(nextMonth)}
                        />
                      </div>
                    </div>
                    <PaymentsWeekStrip
                      date={activeDay}
                      todayKey={today}
                      badges={calendarBadges}
                      onSelectDate={setSelectedDay}
                    />
                  </div>
                ) : (
                  <Calendar
                    month={month}
                    onMonthChange={goToMonth}
                    value={activeDay}
                    onSelect={setSelectedDay}
                    dayBadges={calendarBadges}
                    showToday={false}
                  />
                )}
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-ui-9 text-text-secondary">
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2 w-2 rounded-full bg-status-positive" aria-hidden="true" />
                    Cobro
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2 w-2 rounded-full bg-accent-default" aria-hidden="true" />
                    Pago
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2 w-2 rounded-full bg-status-danger" aria-hidden="true" />
                    Saldo negativo
                  </span>
                </div>
                <div className="border-t border-border-subtle pt-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-ui-9-strong uppercase tracking-overline text-text-secondary">
                      {formatShortDate(activeDay)}
                    </span>
                    {isMinimum ? <Badge tone="negative">Punto más bajo</Badge> : null}
                  </div>
                  {dayEntries.length === 0 ? (
                    <p className="mt-1 text-ui-10 text-text-secondary">Sin apuntes.</p>
                  ) : (
                    <div className="mt-1 flex flex-col gap-0.5">
                      {dayEntries.slice(0, 2).map((entry) => (
                        <div
                          key={entry.key}
                          className="flex items-baseline justify-between gap-3 text-ui-10"
                        >
                          <span className="truncate text-text-secondary">{entry.concept}</span>
                          <span className="shrink-0 font-tabular font-semibold">
                            {formatMinor(entry.amountMinor, entry.currency)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                  {daySeries ? (
                    <div className="mt-1 flex items-baseline justify-between gap-3 text-ui-10">
                      <span className="text-text-secondary">Saldo al cerrar el día</span>
                      <span
                        className={cn(
                          'shrink-0 font-tabular font-semibold',
                          daySeries.negative && 'text-status-danger-text',
                        )}
                      >
                        {formatMinor(daySeries.balanceMinor, activeCurrency)}
                      </span>
                    </div>
                  ) : null}
                </div>
              </CalendarPanel>

              {canGoNext ? (
                <Link
                  href={`/pagos/planificacion?mes=${nextMonth}`}
                  className="flex items-center justify-between gap-2 text-ui-10 text-text-secondary hover:text-text-primary"
                >
                  <span>
                    {shortMonth(nextMonth)}
                    {nextNet !== undefined ? (
                      <span className="font-tabular font-semibold text-text-primary">
                        {' · '}
                        {formatMinor(nextNet, activeCurrency, { signed: true })}
                      </span>
                    ) : null}
                  </span>
                  <span className="inline-flex items-center gap-1 font-semibold text-accent-strong">
                    Ver mes
                    <IconChevronLeft size={16} className="rotate-180" />
                  </span>
                </Link>
              ) : null}
            </Card>
          </div>
        }
      >
        <div className="flex min-w-0 flex-col gap-3">
          <div className="flex flex-col gap-2" data-planner-toolbar>
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-ui-22-bold text-text-primary">{monthTitle(month)}</h2>
                <p className="mt-1 text-ui-10 text-text-secondary">
                  {empty
                    ? 'Sin movimientos'
                    : past
                      ? `${planner.entries.length} ${planner.entries.length === 1 ? 'apunte' : 'apuntes'} · mes cerrado`
                      : `${planner.entries.length} ${planner.entries.length === 1 ? 'apunte' : 'apuntes'} · ${pendingCount} por hacer`}
                </p>
              </div>
              <div className="flex items-center gap-1">
                {month !== currentMonth ? (
                  <Button variant="tertiary" size="sm" onClick={() => goToMonth(currentMonth)}>
                    Hoy
                  </Button>
                ) : null}
                <IconButton
                  aria-label="Mes anterior"
                  icon={<IconChevronLeft size={18} />}
                  disabled={!canGoPrevious}
                  onClick={() => goToMonth(shiftPlannerMonth(month, -1))}
                />
                <IconButton
                  aria-label="Mes siguiente"
                  icon={<IconChevronLeft size={18} className="rotate-180" />}
                  disabled={!canGoNext}
                  onClick={() => goToMonth(nextMonth)}
                />
              </div>
            </div>
            {planner.entries.length > 0 ? (
              <div className="flex items-center gap-2">
                <div
                  role="progressbar"
                  aria-label="Apuntes marcados"
                  aria-valuemin={0}
                  aria-valuemax={planner.entries.length}
                  aria-valuenow={paidCount}
                  className="h-2 flex-1 overflow-hidden rounded-full bg-surface-sunken"
                >
                  <div
                    className={cn(
                      'h-full rounded-full',
                      past ? 'bg-border-strong' : 'bg-status-positive',
                    )}
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>
                <span className="text-ui-10 font-semibold text-text-secondary">
                  {paidCount} de {planner.entries.length}
                </span>
              </div>
            ) : null}
          </div>

          {empty ? (
            <StatePage
              layout="panel"
              type="empty"
              title={
                noPayments
                  ? 'Todavía no hay movimientos previstos'
                  : `Sin movimientos en ${monthLabel.toLowerCase()}`
              }
              description={
                noPayments
                  ? 'Añade un gasto o un ingreso previsto, o crea una suscripción o un pago a plazos en Pagos.'
                  : 'Cambia de mes, añade una partida o revisa tus pagos programados.'
              }
              primaryAction={
                <Button onClick={() => setCreatingPlanned(true)}>Añadir partida</Button>
              }
              secondaryAction={
                <ActionLink href="/pagos" variant="secondary">
                  Ir a Pagos
                </ActionLink>
              }
            />
          ) : (
            <div className="flex flex-col gap-4" data-planner-list>
              {dayGroups.map((group) => (
                <section
                  key={group.date}
                  aria-label={daySectionLabel(group.date, today)}
                  className="flex flex-col gap-1.5"
                >
                  <div className="flex items-baseline justify-between gap-3 px-4">
                    <h2 className="text-ui-12-strong text-text-primary">
                      {daySectionLabel(group.date, today)}
                    </h2>
                    <span className="flex items-baseline gap-2 text-ui-10 text-text-secondary">
                      <span>
                        {group.entries.length === 1
                          ? '1 apunte'
                          : `${group.entries.length} apuntes`}
                      </span>
                      {group.totals.length > 0 ? <span aria-hidden="true">·</span> : null}
                      {group.totals.length > 0 ? (
                        <span className="font-tabular text-ui-11-strong text-text-primary">
                          {group.totals.map((total, index) => (
                            <span key={total.currency}>
                              {index > 0 ? ' · ' : null}
                              {formatMinor(total.netMinor, total.currency, { signed: true })}
                            </span>
                          ))}
                        </span>
                      ) : null}
                    </span>
                  </div>
                  <Card padding="none" className="overflow-hidden">
                    <div className="flex flex-col divide-y divide-border-subtle">
                      {group.entries.map((entry) => (
                        <PlannerRow
                          key={entry.key}
                          entry={entry}
                          today={today}
                          categoryColor={categoryColors[entry.category]}
                          busy={busyKey === entry.key}
                          disabled={Boolean(busyKey)}
                          onMark={() => markPaid(entry)}
                          onUnmark={() => unmarkPlanned(entry)}
                          onEdit={() =>
                            setEditingPlanned(
                              entry.kind === 'planned' ? findPlanned(entry.entityId) : null,
                            )
                          }
                        />
                      ))}
                    </div>
                  </Card>
                </section>
              ))}
            </div>
          )}
        </div>
      </DetailColumns>

      <PlannedMovementDialog
        accounts={activeAccounts}
        defaultDate={month === currentMonth ? today : `${month}-01`}
        open={creatingPlanned}
        onClose={() => setCreatingPlanned(false)}
      />
      <PlannedMovementDialog
        accounts={activeAccounts}
        planned={editingPlanned ?? undefined}
        settled={editingPlannedSettled}
        open={Boolean(editingPlanned)}
        onClose={() => setEditingPlanned(null)}
      />
    </>
  );
}

function PlannerRow({
  entry,
  today,
  categoryColor,
  busy,
  disabled,
  onMark,
  onUnmark,
  onEdit,
}: {
  entry: PlannerEntry;
  today: string;
  categoryColor?: string;
  busy: boolean;
  disabled: boolean;
  onMark: () => void;
  onUnmark: () => void;
  onEdit: () => void;
}) {
  const detailHref =
    entry.kind === 'recurrence'
      ? `/recurrentes/${entry.entityId}`
      : entry.kind === 'installment'
        ? `/cuotas/${entry.entityId}`
        : null;
  const movementHref = entry.movementId ? `/movimientos/${entry.movementId}` : null;
  const planned = entry.kind === 'planned';
  const paid = entry.status === 'paid';
  const overdue = entry.status === 'overdue';
  const actionLabel = entry.type === 'income' ? 'Marcar cobrado' : 'Marcar pagado';
  const dateLabel = entry.date === today ? 'Hoy' : formatShortDate(entry.date);
  const statusText = plannerStatusLabel(entry);
  const hasLink = Boolean(movementHref) || (!planned && Boolean(detailHref));
  const canToggle = entry.actionable || (planned && paid);
  const checkboxLabel =
    planned && paid
      ? `Desmarcar partida: ${entry.concept}`
      : entry.actionable
        ? `${actionLabel}: ${entry.concept}`
        : paid
          ? `${statusText}: ${entry.concept}`
          : `Pendiente: ${entry.concept}`;
  const checkboxTitle =
    planned && paid
      ? 'Desmarcar y volver a pendiente'
      : paid
        ? 'Registrado en movimientos'
        : entry.actionable
          ? undefined
          : 'Marca antes la ocurrencia anterior';

  const content = (
    <>
      <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5">
        <span
          className={cn(
            'truncate text-ui-14-strong',
            paid ? 'text-text-secondary' : 'text-text-primary',
          )}
        >
          {entry.concept}
        </span>
        {entry.type === 'income' ? <Badge tone="positive">Ingreso</Badge> : null}
        {planned ? <Badge tone="neutral">Partida</Badge> : null}
        {overdue ? <Badge tone="negative">{statusText}</Badge> : null}
      </span>
      <span className="flex min-w-0 items-center gap-1.5 truncate text-ui-11 text-text-secondary">
        {categoryColor ? <CategoryDot color={categoryColor} /> : null}
        <span className="truncate">
          {entry.detail} · {entry.accountName}
        </span>
      </span>
    </>
  );

  const middleClass =
    'flex min-w-0 flex-1 flex-col gap-0.5 rounded-md text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring';

  return (
    <div data-planner-entry={entry.key} className="flex items-center gap-3 px-4 py-3.5">
      <button
        type="button"
        role="checkbox"
        aria-checked={paid}
        aria-label={checkboxLabel}
        title={checkboxTitle}
        disabled={disabled || busy || !canToggle}
        onClick={() => (planned && paid ? onUnmark() : onMark())}
        className={cn(
          'grid h-10 w-10 shrink-0 place-items-center rounded-full transition-colors duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring',
          paid
            ? 'bg-status-positive-soft text-status-positive-text'
            : overdue
              ? 'bg-status-danger-soft text-status-danger-text'
              : 'bg-surface-sunken text-text-tertiary',
          canToggle && !disabled && !busy
            ? 'cursor-pointer hover:ring-2 hover:ring-border-strong'
            : 'cursor-default',
          !paid && !canToggle ? 'opacity-60' : null,
        )}
      >
        <Icon name="check" size={18} />
      </button>

      {movementHref ? (
        <Link
          href={movementHref}
          aria-label={`Ver movimiento de ${entry.concept} · ${dateLabel}`}
          className={cn(middleClass, 'hover:text-accent-strong')}
        >
          {content}
        </Link>
      ) : planned ? (
        <div className={middleClass}>{content}</div>
      ) : (
        <Link
          href={detailHref ?? '/pagos/planificacion'}
          aria-label={`Ver detalle de ${entry.concept}`}
          className={cn(middleClass, 'hover:text-accent-strong')}
        >
          {content}
        </Link>
      )}

      <div className="flex shrink-0 flex-col items-end gap-0.5">
        <Amount
          minor={entry.amountMinor}
          currency={entry.currency}
          type={entry.type === 'income' ? 'income' : undefined}
          signed={entry.type === 'income'}
          className="text-ui-14-strong"
        />
        {overdue ? (
          <span className="text-ui-10 font-semibold text-status-danger-text">{statusText}</span>
        ) : null}
      </div>

      {planned && !paid ? (
        <IconButton
          size="sm"
          aria-label={`Editar partida: ${entry.concept}`}
          icon={<Icon name="pencil" size={16} />}
          onClick={onEdit}
          disabled={disabled}
        />
      ) : null}

      {hasLink ? (
        <IconChevronLeft
          size={16}
          className="hidden shrink-0 rotate-180 text-text-tertiary sm:block"
          aria-hidden="true"
        />
      ) : null}
    </div>
  );
}
