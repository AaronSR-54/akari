'use client';

import Link from 'next/link';
import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { addMonths, endOfMonth, format } from 'date-fns';
import { es } from 'date-fns/locale';
import {
  addFrequency,
  formatMinor,
  frequencyLabel,
  installmentAmounts,
  installmentDueDate,
  installmentProgress,
  nextInstallment,
  type Recurrence,
} from '@akari/domain';
import {
  Amount,
  Badge,
  Button,
  Calendar,
  Card,
  CategoryDot,
  Icon,
  IconChevronLeft,
  SectionHeader,
  Stack,
  TabSwitch,
  StatePage,
  cn,
} from '@akari/ui';
import {
  useAccounts,
  useCategoryColors,
  useInstallments,
  useMovements,
  useRecurrences,
  useSettings,
} from '../hooks';
import { paymentDayBadges, type PaymentCalendarEntry } from '../payment-calendar';
import { TickerNumber } from '../ticker-number';
import { ActionLink } from '../action-link';
import { planPaymentEntries, recurrencePaymentEntries } from '../../lib/payment-entries';
import { balanceOrZero } from '../../lib/balances';
import { PageTitle } from '../page-title';
import { PageHeaderResponsive } from '../page-header-responsive';
import { PageLoader } from '../page-loader';
import { InstallmentPlanDialog } from '../installment-plan-dialog';
import { RecurrenceDialog } from '../recurrence-dialog';
import { appTodayKey } from '../../lib/clock';
import {
  formatMonthYear,
  formatShortDate,
  parseDateOnly,
} from '../../lib/format';

type PaymentsFilter = 'all' | 'recurrences' | 'installments';

/** Meses de proyección de las recurrencias en la lista. */
const RECURRENCE_HORIZON_MONTHS = 12;
const MAX_OCCURRENCES = 400;

type PaymentStatus = 'pending' | 'overdue' | 'paused' | 'completed' | 'finished';

type PaymentEntry = {
  /** Identificador único de la fila: la entidad o una de sus ocurrencias. */
  occurrence: string;
  id: string;
  kind: 'recurrence' | 'installment';
  concept: string;
  category: string;
  accountName: string;
  amountMinor: number;
  currency: string;
  date: string;
  status: PaymentStatus;
  meta: string;
  income: boolean;
};

function monthlyEquivalent(amountMinor: number, frequency: Recurrence['frequency']) {
  if (frequency === 'weekly') return Math.round((amountMinor * 52) / 12);
  if (frequency === 'yearly') return Math.round(amountMinor / 12);
  return amountMinor;
}

function groupLabel(date: string) {
  const label = format(parseDateOnly(date), "MMMM 'de' yyyy", { locale: es });
  return label.charAt(0).toUpperCase() + label.slice(1);
}

export function PaymentsScreen() {
  const accounts = useAccounts();
  const recurrences = useRecurrences();
  const plans = useInstallments();
  const settings = useSettings();
  const movements = useMovements();
  const categoryColors = useCategoryColors();
  const [filter, setFilter] = useState<PaymentsFilter>('all');
  const [creatingRecurrence, setCreatingRecurrence] = useState(false);
  const [creatingPlan, setCreatingPlan] = useState(false);
  const leftColumnRef = useRef<HTMLDivElement>(null);

  // La izquierda se queda fija mientras la derecha avanza, como en el detalle de
  // cuenta. Solo se le pone scroll propio si no cabe en la ventana, para no
  // recortar su final en pantallas muy bajas.
  useLayoutEffect(() => {
    const left = leftColumnRef.current;
    const scroll = left?.closest<HTMLElement>('[data-shell-scroll]');
    if (!left || !scroll) return;
    const update = () => {
      left.style.removeProperty('max-height');
      left.style.removeProperty('overflow-y');
      if (!window.matchMedia('(min-width: 1024px)').matches) return;
      const padTop = Number.parseFloat(window.getComputedStyle(scroll).paddingTop) || 0;
      const available = scroll.clientHeight - padTop - 16;
      if (left.offsetHeight <= available) return;
      left.style.maxHeight = `${available}px`;
      left.style.overflowY = 'auto';
    };
    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, [accounts, plans, recurrences]);

  const today = appTodayKey();

  const activeAccounts = useMemo(
    () => (accounts ?? []).filter((account) => !account.archivedAt),
    [accounts],
  );
  const activeIds = useMemo(
    () => new Set(activeAccounts.map((account) => account.id)),
    [activeAccounts],
  );
  const accountName = (id: string) =>
    accounts?.find((account) => account.id === id)?.name ?? '—';

  const visibleRecurrences = useMemo(
    () =>
      (recurrences ?? [])
        .filter((recurrence) => activeIds.has(recurrence.accountId))
        .sort((a, b) => {
          if (Boolean(a.paused) !== Boolean(b.paused)) return a.paused ? 1 : -1;
          return a.nextDate.localeCompare(b.nextDate);
        }),
    [recurrences, activeIds],
  );
  const visiblePlans = useMemo(
    () =>
      (plans ?? [])
        .filter((plan) => activeIds.has(plan.accountId))
        .sort((a, b) => {
          const nextA = nextInstallment(a)?.dueDate ?? '9999-12-31';
          const nextB = nextInstallment(b)?.dueDate ?? '9999-12-31';
          return nextA.localeCompare(nextB);
        }),
    [plans, activeIds],
  );

  const entries = useMemo<PaymentEntry[]>(() => {
    const recurrenceEntries: PaymentEntry[] = visibleRecurrences.map((recurrence) => ({
      occurrence: recurrence.id,
      id: recurrence.id,
      kind: 'recurrence',
      concept: recurrence.concept,
      category: recurrence.category,
      accountName: accountName(recurrence.accountId),
      amountMinor: recurrence.amountMinor,
      currency: recurrence.currency,
      date: recurrence.nextDate,
      status: recurrence.paused
        ? 'paused'
        : recurrence.nextDate < today
          ? 'overdue'
          : 'pending',
      meta: `${frequencyLabel(recurrence.frequency)} · ${accountName(recurrence.accountId)}`,
      income: recurrence.type === 'income',
    }));
    const planEntries: PaymentEntry[] = visiblePlans.map((plan) => {
      const next = nextInstallment(plan);
      const progress = installmentProgress(plan);
      return {
        occurrence: plan.id,
        id: plan.id,
        kind: 'installment',
        concept: plan.concept,
        category: 'A plazos',
        accountName: accountName(plan.accountId),
        amountMinor: next?.amountMinor ?? 0,
        currency: plan.currency,
        date: next?.dueDate ?? plan.firstDueDate,
        status: plan.finishedAt
          ? 'finished'
          : !next
            ? 'completed'
            : next.dueDate < today
              ? 'overdue'
              : 'pending',
        meta: plan.finishedAt
          ? `${progress.paid} de ${progress.total} cuotas · ${accountName(plan.accountId)}`
          : next
            ? `Cuota ${next.number} de ${plan.installments} · ${accountName(plan.accountId)}`
            : `${progress.total} cuotas registradas · ${accountName(plan.accountId)}`,
        income: false,
      };
    });
    return [...recurrenceEntries, ...planEntries];
  }, [visibleRecurrences, visiblePlans, accounts, today]);

  const filtered = useMemo(() => {
    if (filter === 'recurrences') return entries.filter((entry) => entry.kind === 'recurrence');
    if (filter === 'installments') return entries.filter((entry) => entry.kind === 'installment');
    return entries;
  }, [entries, filter]);

  const calendarEntries = useMemo<PaymentCalendarEntry[]>(() => {
    const list: PaymentCalendarEntry[] = [];
    if (filter !== 'installments') {
      for (const recurrence of visibleRecurrences) {
        list.push(...recurrencePaymentEntries(recurrence, movements ?? [], today));
      }
    }
    if (filter !== 'recurrences') {
      for (const plan of visiblePlans) {
        list.push(
          ...planPaymentEntries(plan, today, { includeUnpaid: !plan.finishedAt }),
        );
      }
    }
    return list;
  }, [filter, visibleRecurrences, visiblePlans, movements, today]);
  const calendarBadges = useMemo(() => paymentDayBadges(calendarEntries), [calendarEntries]);

  const totals = useMemo(() => {
    const monthly = new Map<string, number>();
    for (const entry of filtered) {
      if (entry.status === 'paused' || entry.status === 'completed' || entry.status === 'finished') continue;
      if (entry.income) continue;
      const amount =
        entry.kind === 'recurrence'
          ? monthlyEquivalent(
              entry.amountMinor,
              visibleRecurrences.find((recurrence) => recurrence.id === entry.id)?.frequency ??
                'monthly',
            )
          : entry.amountMinor;
      monthly.set(entry.currency, (monthly.get(entry.currency) ?? 0) + amount);
    }
    return {
      monthly: [...monthly.entries()].map(([currency, minor]) => ({ currency, minor })),
    };
  }, [filtered, visibleRecurrences]);

  // Cada cobro aparece en el mes en el que se pasa: las cuotas de un plan se
  // repiten mes a mes y las recurrencias se proyectan doce meses completos.
  const scheduleEntries = useMemo<PaymentEntry[]>(() => {
    const list: PaymentEntry[] = [];
    const horizon = format(
      endOfMonth(addMonths(parseDateOnly(today), RECURRENCE_HORIZON_MONTHS)),
      'yyyy-MM-dd',
    );
    if (filter !== 'installments') {
      for (const recurrence of visibleRecurrences) {
        if (recurrence.paused) continue;
        let cursor = recurrence.nextDate;
        for (let index = 0; index < MAX_OCCURRENCES && cursor <= horizon; index += 1) {
          if (recurrence.endDate && cursor > recurrence.endDate) break;
          list.push({
            occurrence: `${recurrence.id}-${cursor}`,
            id: recurrence.id,
            kind: 'recurrence',
            concept: recurrence.concept,
            category: recurrence.category,
            accountName: accountName(recurrence.accountId),
            amountMinor: recurrence.amountMinor,
            currency: recurrence.currency,
            date: cursor,
            status: cursor < today ? 'overdue' : 'pending',
            meta: `${frequencyLabel(recurrence.frequency)} · ${accountName(recurrence.accountId)}`,
            income: recurrence.type === 'income',
          });
          cursor = addFrequency(cursor, recurrence.frequency);
        }
      }
    }
    if (filter !== 'recurrences') {
      for (const plan of visiblePlans) {
        if (plan.finishedAt) continue;
        const amounts = installmentAmounts(plan);
        amounts.forEach((amount, position) => {
          if (position < plan.paidInstallments) return;
          const date = installmentDueDate(plan, position);
          if (date > horizon) return;
          list.push({
            occurrence: `${plan.id}-${position + 1}`,
            id: plan.id,
            kind: 'installment',
            concept: plan.concept,
            category: 'A plazos',
            accountName: accountName(plan.accountId),
            amountMinor: amount,
            currency: plan.currency,
            date,
            status: date < today ? 'overdue' : 'pending',
            meta: `Cuota ${position + 1} de ${plan.installments} · ${accountName(plan.accountId)}`,
            income: false,
          });
        });
      }
    }
    return list;
  }, [filter, visibleRecurrences, visiblePlans, accountName, today]);

  const monthGroups = useMemo(() => {
    const map = new Map<string, PaymentEntry[]>();
    for (const entry of scheduleEntries) {
      const key = entry.date.slice(0, 7);
      map.set(key, [...(map.get(key) ?? []), entry]);
    }
    return [...map.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([key, items]) => {
        const totals = new Map<string, number>();
        for (const item of items) {
          if (item.income) continue;
          totals.set(item.currency, (totals.get(item.currency) ?? 0) + item.amountMinor);
        }
        return {
          key,
          label: groupLabel(items[0]?.date ?? `${key}-01`),
          entries: items.sort(
            (a, b) => a.date.localeCompare(b.date) || a.concept.localeCompare(b.concept),
          ),
          totals: [...totals.entries()].map(([currency, minor]) => ({ currency, minor })),
        };
      });
  }, [scheduleEntries]);

  const pausedEntries = filtered.filter((entry) => entry.status === 'paused');
  const completedEntries = filtered.filter((entry) => entry.status === 'completed');
  const finishedEntries = filtered.filter((entry) => entry.status === 'finished');
  const empty = filtered.length === 0;
  if (!accounts || !recurrences || !plans) {
    return <PageLoader />;
  }

  return (
    <div>
      <PageTitle title="Pagos" />
      <div className="flex flex-col">
        <div className="hidden md:block">
          <PageHeaderResponsive
            title="Pagos"
            description="Tus suscripciones, facturas y compras a plazos en un solo calendario."
            titleAction={
              <ActionLink href="/planificador" variant="secondary">
                Planificador
              </ActionLink>
            }
          />
        </div>
        <div className="mt-2 mb-1 flex items-center justify-between gap-3 md:hidden">
          <h1 className="text-ui-28-bold text-text-primary">Pagos</h1>
          <Link
            href="/planificador"
            className="text-ui-11-strong text-accent-strong underline-offset-4 hover:underline"
          >
            Planificador
          </Link>
        </div>

        <div className="grid gap-5 lg:grid-cols-[minmax(0,300px)_minmax(0,1fr)] lg:items-start xl:grid-cols-[minmax(0,340px)_minmax(0,1fr)]">
          <div
            ref={leftColumnRef}
            data-payments-aside
            className="flex min-w-0 flex-col gap-4 self-start lg:sticky lg:top-0 lg:overscroll-contain lg:pr-1"
          >
            <div data-hero="payments" className="flex flex-col gap-1">
              <p className="text-[13px] font-bold leading-normal text-text-primary">
                Compromiso mensual
                <span className="font-normal italic"> · {formatMonthYear()}</span>
              </p>
              <div className="flex flex-wrap items-baseline gap-x-4">
                {balanceOrZero(totals.monthly, settings?.primaryCurrency ?? 'EUR').map((value) => (
                  <TickerNumber
                    key={value.currency}
                    value={value.minor}
                    format={(minor) => formatMinor(minor, value.currency)}
                    className="font-tabular text-[40px] font-bold leading-none text-text-primary xl:text-[52px]"
                  />
                ))}
              </div>
            </div>

            <TabSwitch
              ariaLabel="Tipo de pago"
              options={[
                { value: 'all', label: 'Todo' },
                { value: 'recurrences', label: 'Recurrentes' },
                { value: 'installments', label: 'A plazos' },
              ]}
              value={filter}
              onChange={(value) => setFilter(value as PaymentsFilter)}
            />

            <div className="grid grid-cols-2 gap-2 md:grid-cols-1">
              <Button
                variant="secondary"
                size="sm"
                className="w-full"
                icon={<Icon name="add" size={16} />}
                onClick={() => setCreatingRecurrence(true)}
              >
                <span className="md:hidden">Recurrente</span>
                <span className="hidden md:inline">Añadir recurrente</span>
              </Button>
              <Button
                variant="secondary"
                size="sm"
                className="w-full"
                icon={<Icon name="add" size={16} />}
                onClick={() => setCreatingPlan(true)}
              >
                <span className="md:hidden">A plazos</span>
                <span className="hidden md:inline">Añadir a plazos</span>
              </Button>
            </div>

            <Card padding="md" className="flex flex-col gap-2.5" data-payments-calendar>
              <SectionHeader title="Calendario" />
              <Calendar dayBadges={calendarBadges} dense showToday={false} />
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-ui-9 text-text-secondary">
                <span className="inline-flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-status-positive" aria-hidden="true" />
                  Pagado
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-accent-default" aria-hidden="true" />
                  Pendiente
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-status-danger" aria-hidden="true" />
                  Vencido
                </span>
              </div>
            </Card>
          </div>

          <div className="min-w-0 lg:flex lg:flex-col lg:self-stretch">
            {empty ? (
              <StatePage
                layout="panel"
                type="empty"
                title={
                  entries.length === 0
                    ? 'Todavía no hay pagos programados'
                    : 'No hay pagos de este tipo'
                }
                description={
                  entries.length === 0
                    ? 'Añade una suscripción, una factura o una compra a plazos para verla aquí y en tu calendario.'
                    : 'Cambia el filtro o añade un pago nuevo.'
                }
                primaryAction={
                  <Button onClick={() => setCreatingRecurrence(true)}>Añadir un pago</Button>
                }
              />
            ) : (
              <Stack gap={5}>
                {monthGroups.map((group) => (
                  <section key={group.key} aria-label={group.label} className="flex flex-col gap-1.5">
                    <div className="flex items-baseline justify-between gap-3 px-4">
                      <h2 className="text-ui-12-strong text-text-primary">{group.label}</h2>
                      <span className="flex items-baseline gap-2 text-ui-10 text-text-secondary">
                        <span>
                          {group.entries.length === 1
                            ? '1 pago'
                            : `${group.entries.length} pagos`}
                        </span>
                        {group.totals.length > 0 ? (
                          <span aria-hidden="true">·</span>
                        ) : null}
                        {group.totals.length > 0 ? (
                          <span
                            data-month-total={group.key}
                            className="font-tabular text-ui-11-strong text-text-primary"
                          >
                            {group.totals.map((total, index) => (
                              <span key={total.currency}>
                                {index > 0 ? ' · ' : null}
                                {formatMinor(total.minor, total.currency)}
                              </span>
                            ))}
                          </span>
                        ) : null}
                      </span>
                    </div>
                    <Card padding="none" className="overflow-hidden">
                      <div className="flex flex-col divide-y divide-border-subtle">
                        {group.entries.map((entry) => (
                          <PaymentRow
                            key={`${entry.kind}-${entry.occurrence}`}
                            entry={entry}
                            today={today}
                            categoryColor={categoryColors?.[entry.category]}
                          />
                        ))}
                      </div>
                    </Card>
                  </section>
                ))}

                {pausedEntries.length > 0 ? (
                  <section aria-label="Pausadas" className="flex flex-col gap-1.5">
                    <h2 className="px-4 text-ui-12-strong text-text-primary">Pausadas</h2>
                    <Card padding="none" className="overflow-hidden">
                      <div className="flex flex-col divide-y divide-border-subtle">
                        {pausedEntries.map((entry) => (
                          <PaymentRow
                            key={`${entry.kind}-${entry.occurrence}`}
                            entry={entry}
                            today={today}
                            categoryColor={categoryColors?.[entry.category]}
                          />
                        ))}
                      </div>
                    </Card>
                  </section>
                ) : null}

                {completedEntries.length > 0 ? (
                  <section aria-label="Completados" className="flex flex-col gap-1.5">
                    <h2 className="px-4 text-ui-12-strong text-text-primary">Completados</h2>
                    <Card padding="none" className="overflow-hidden">
                      <div className="flex flex-col divide-y divide-border-subtle">
                        {completedEntries.map((entry) => (
                          <PaymentRow
                            key={`${entry.kind}-${entry.occurrence}`}
                            entry={entry}
                            today={today}
                            categoryColor={categoryColors?.[entry.category]}
                          />
                        ))}
                      </div>
                    </Card>
                  </section>
                ) : null}

                {finishedEntries.length > 0 ? (
                  <section aria-label="Finalizados" className="flex flex-col gap-1.5">
                    <h2 className="px-4 text-ui-12-strong text-text-primary">Finalizados</h2>
                    <Card padding="none" className="overflow-hidden">
                      <div className="flex flex-col divide-y divide-border-subtle">
                        {finishedEntries.map((entry) => (
                          <PaymentRow
                            key={`${entry.kind}-${entry.occurrence}`}
                            entry={entry}
                            today={today}
                            categoryColor={categoryColors?.[entry.category]}
                          />
                        ))}
                      </div>
                    </Card>
                  </section>
                ) : null}
              </Stack>
            )}
          </div>
        </div>
      </div>

      <InstallmentPlanDialog
        accounts={activeAccounts}
        open={creatingPlan}
        onClose={() => setCreatingPlan(false)}
      />
      <RecurrenceDialog
        accounts={activeAccounts}
        open={creatingRecurrence}
        onClose={() => setCreatingRecurrence(false)}
      />
    </div>
  );
}

function PaymentRow({
  entry,
  today,
  categoryColor,
}: {
  entry: PaymentEntry;
  today: string;
  categoryColor?: string;
}) {
  const href = entry.kind === 'recurrence' ? `/recurrentes/${entry.id}` : `/cuotas/${entry.id}`;
  const status = entry.status;
  return (
    <Link
      href={href}
      data-recurrence={entry.kind === 'recurrence' ? entry.id : undefined}
      data-installment-plan={entry.kind === 'installment' ? entry.id : undefined}
      aria-label={`Ver detalle de ${entry.concept} · ${formatShortDate(entry.date)}`}
      className="group flex items-center gap-3 px-4 py-3.5 transition-colors duration-fast hover:bg-surface-sunken focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-focus-ring"
    >
      <span
        className={cn(
          'grid h-10 w-10 shrink-0 place-items-center rounded-full',
          status === 'overdue'
            ? 'bg-status-danger-soft text-status-danger-text'
            : status === 'paused' || status === 'completed' || status === 'finished'
              ? 'bg-surface-sunken text-text-tertiary'
              : 'bg-surface-sunken text-text-secondary',
        )}
        aria-hidden="true"
      >
        <Icon
          name={
            entry.income ? 'arrows' : entry.kind === 'recurrence' ? 'clock' : 'calendar'
          }
          size={18}
        />
      </span>

      <div className="min-w-0 flex-1">
        <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5">
          <span className="truncate text-ui-14-strong text-text-primary">{entry.concept}</span>
          {entry.income ? <Badge tone="positive">Ingreso</Badge> : null}
          {status === 'paused' ? <Badge tone="neutral">Pausada</Badge> : null}
          {status === 'completed' ? <Badge tone="positive">Completado</Badge> : null}
          {status === 'finished' ? <Badge tone="neutral">Finalizado</Badge> : null}
        </div>
        <p className="flex min-w-0 items-center gap-1.5 truncate text-ui-11 text-text-secondary">
          {categoryColor ? <CategoryDot color={categoryColor} /> : null}
          <span className="truncate">{entry.meta}</span>
        </p>
      </div>

      <div className="flex shrink-0 flex-col items-end gap-0.5">
        <Amount
          minor={entry.amountMinor}
          currency={entry.currency}
          type={entry.income ? 'income' : undefined}
          signed={entry.income}
          className="text-ui-14-strong"
        />
        <span
          className={cn(
            'text-ui-10',
            status === 'overdue' ? 'font-semibold text-status-danger-text' : 'text-text-secondary',
          )}
        >
          {status === 'completed'
            ? 'Sin cuotas'
            : status === 'finished'
              ? 'Fuera de seguimiento'
              : status === 'paused'
                ? 'En pausa'
                : `${entry.date === today ? 'Hoy' : formatShortDate(entry.date)}${
                    status === 'overdue' ? ' · Vencido' : ''
                  }`}
        </span>
      </div>

      <IconChevronLeft
        size={16}
        className="shrink-0 rotate-180 text-text-tertiary transition-transform duration-fast group-hover:translate-x-0.5"
        aria-hidden="true"
      />
    </Link>
  );
}
