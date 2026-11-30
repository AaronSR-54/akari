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
  plannerMonthRange,
  registerInstallment,
  shiftPlannerMonth,
  type PlannerEntry,
} from '@akari/domain';
import {
  Amount,
  Badge,
  Button,
  Card,
  CategoryDot,
  Icon,
  IconButton,
  IconChevronLeft,
  SectionHeader,
  Stack,
  StatePage,
  cn,
  useToast,
} from '@akari/ui';
import {
  useAccounts,
  useCategoryColors,
  useInstallments,
  useMovements,
  useRecurrences,
} from '../hooks';
import { useData } from '../providers';
import { ActionLink } from '../action-link';
import { PageTitle } from '../page-title';
import { PageHeaderResponsive } from '../page-header-responsive';
import { PageLoader } from '../page-loader';
import { TickerNumber } from '../ticker-number';
import { appTodayKey } from '../../lib/clock';
import { CURRENT_USER } from '../../lib/current-user';
import { errorMessage, formatMonthKey, formatShortDate } from '../../lib/format';

const statusTone = {
  paid: 'positive',
  pending: 'neutral',
  overdue: 'negative',
} as const;

const statusLabel = {
  paid: 'Pagado',
  pending: 'Pendiente',
  overdue: 'Vencido',
} as const;

export function PlannerScreen() {
  const accounts = useAccounts();
  const recurrences = useRecurrences();
  const plans = useInstallments();
  const movements = useMovements();
  const categoryColors = useCategoryColors();
  const { repositories } = useData();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const today = appTodayKey();
  const currentMonth = today.slice(0, 7);

  const range = useMemo(
    () =>
      plannerMonthRange({
        today,
        accounts: accounts ?? [],
        recurrences: recurrences ?? [],
        plans: plans ?? [],
        movements: movements ?? [],
      }),
    [today, accounts, recurrences, plans, movements],
  );

  const month = clampPlannerMonth(searchParams.get('mes'), range, today);
  const past = month < currentMonth;
  const nextMonth = shiftPlannerMonth(month, 1);
  const canGoPrevious = isPlannerMonthInRange(shiftPlannerMonth(month, -1), range);
  const canGoNext = isPlannerMonthInRange(nextMonth, range);

  const planner = useMemo(
    () =>
      buildPlannerMonth({
        today,
        month,
        accounts: accounts ?? [],
        recurrences: recurrences ?? [],
        plans: plans ?? [],
        movements: movements ?? [],
      }),
    [today, month, accounts, recurrences, plans, movements],
  );

  const nextPlanner = useMemo(
    () =>
      buildPlannerMonth({
        today,
        month: nextMonth,
        accounts: accounts ?? [],
        recurrences: recurrences ?? [],
        plans: plans ?? [],
        movements: movements ?? [],
      }),
    [today, nextMonth, accounts, recurrences, plans, movements],
  );

  if (!accounts || !recurrences || !plans || !movements) {
    return <PageLoader />;
  }

  const goToMonth = (value: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (value === currentMonth) {
      params.delete('mes');
    } else {
      params.set('mes', value);
    }
    const query = params.toString();
    router.replace(query ? `/planificador?${query}` : '/planificador');
  };

  const markPaid = async (entry: PlannerEntry) => {
    if (busyKey) return;
    setBusyKey(entry.key);
    try {
      if (entry.kind === 'recurrence') {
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

  const monthLabel = formatMonthKey(month);
  const monthName = monthLabel.toLowerCase();
  const empty = planner.entries.length === 0;
  const noPayments = recurrences.length === 0 && plans.length === 0;

  return (
    <div>
      <PageTitle title="Planificador" />
      <div className="flex flex-col">
        <div className="hidden md:block">
          <PageHeaderResponsive
            title="Planificador"
            description="Lo que ya has pagado, lo que toca este mes y lo que viene después."
          />
        </div>
        <div className="mt-2 mb-1 flex items-center justify-between gap-3 md:hidden">
          <h1 className="text-ui-28-bold text-text-primary">Planificador</h1>
        </div>

        <div className="mt-4 flex flex-col gap-5">
          <div
            data-planner-toolbar
            className="flex items-center justify-between gap-2 rounded-full border border-border-subtle bg-surface-default px-2 py-1"
          >
            <IconButton
              aria-label="Mes anterior"
              icon={<IconChevronLeft size={18} />}
              disabled={!canGoPrevious}
              onClick={() => goToMonth(shiftPlannerMonth(month, -1))}
            />
            <h2
              aria-live="polite"
              className="text-ui-14-strong text-text-primary"
            >
              {monthLabel}
            </h2>
            <div className="flex items-center gap-1">
              {month !== currentMonth ? (
                <Button variant="tertiary" size="sm" onClick={() => goToMonth(currentMonth)}>
                  Hoy
                </Button>
              ) : null}
              <IconButton
                aria-label="Mes siguiente"
                icon={<IconChevronLeft size={18} className="rotate-180" />}
                disabled={!canGoNext}
                onClick={() => goToMonth(nextMonth)}
              />
            </div>
          </div>

          <div className="grid gap-5 lg:grid-cols-[minmax(0,300px)_minmax(0,1fr)] lg:items-start xl:grid-cols-[minmax(0,340px)_minmax(0,1fr)]">
            <aside className="flex min-w-0 flex-col gap-4 self-start">
              <div data-hero="planner" className="flex flex-col gap-1">
                <p className="text-[13px] font-bold leading-normal text-text-primary">
                  {past ? 'Pagos de' : 'Previsión de'}
                  <span className="font-normal italic"> · {monthLabel}</span>
                </p>
                {planner.totals.length === 0 ? (
                  <p className="text-ui-11 text-text-secondary">Sin pagos previstos.</p>
                ) : (
                  planner.totals.map((total) => (
                    <div
                      key={total.currency}
                      data-planner-currency={total.currency}
                      className="flex flex-col gap-0.5"
                    >
                      <TickerNumber
                        value={total.netMinor}
                        format={(minor) =>
                          formatMinor(minor, total.currency, { signed: true })
                        }
                        className="font-tabular text-[36px] font-bold leading-none text-text-primary xl:text-[44px]"
                      />
                      <p className="text-ui-10 text-text-secondary">
                        Gastos{' '}
                        <Amount
                          minor={total.expensesMinor}
                          currency={total.currency}
                          className="text-ui-11-strong text-text-primary"
                        />
                        <span aria-hidden="true"> · </span>
                        Ingresos{' '}
                        <Amount
                          minor={total.incomesMinor}
                          currency={total.currency}
                          type="income"
                          signed
                          className="text-ui-11-strong"
                        />
                      </p>
                    </div>
                  ))
                )}
                <p className="text-ui-10 text-text-tertiary">
                  {past ? 'Pagado hasta ahora' : 'Gastos e ingresos previstos'} · sin
                  convertir divisas
                </p>
              </div>

              {!past && canGoNext ? (
                <Card padding="md" className="flex flex-col gap-2.5" data-planner-next-month>
                  <SectionHeader
                    title="Previsión del mes siguiente"
                    action={
                      <Link
                        href={`/planificador?mes=${nextMonth}`}
                        className="text-ui-11-strong text-accent-strong underline-offset-4 hover:underline"
                      >
                        Ver mes
                      </Link>
                    }
                  />
                  <p className="text-ui-11 text-text-secondary">{formatMonthKey(nextMonth)}</p>
                  {nextPlanner.totals.length === 0 ? (
                    <p className="text-ui-11 text-text-secondary">Sin pagos previstos.</p>
                  ) : (
                    <ul className="flex flex-col gap-2">
                      {nextPlanner.totals.map((total) => (
                        <li key={total.currency} className="flex flex-col gap-0.5">
                          <span className="flex items-baseline justify-between gap-2">
                            <span className="text-ui-10 text-text-secondary">Neto</span>
                            <TickerNumber
                              value={total.netMinor}
                              format={(minor) =>
                                formatMinor(minor, total.currency, { signed: true })
                              }
                              className="font-tabular text-ui-13-strong text-text-primary"
                            />
                          </span>
                          <span className="text-ui-10 text-text-tertiary">
                            Gastos {formatMinor(total.expensesMinor, total.currency)} ·
                            Ingresos {formatMinor(total.incomesMinor, total.currency)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </Card>
              ) : null}
            </aside>

            <section aria-label={monthLabel} className="min-w-0">
              {empty ? (
                <StatePage
                  layout="panel"
                  type="empty"
                  title={
                    noPayments
                      ? 'Todavía no hay pagos programados'
                      : `Sin pagos en ${monthName}`
                  }
                  description={
                    noPayments
                      ? 'Añade una suscripción, una factura o una compra a plazos para ver aquí su previsión.'
                      : 'Cambia de mes o crea un pago nuevo para planificarlo.'
                  }
                  primaryAction={<ActionLink href="/pagos">Añadir un pago</ActionLink>}
                  secondaryAction={
                    month !== currentMonth ? (
                      <Button variant="secondary" onClick={() => goToMonth(currentMonth)}>
                        Volver al mes actual
                      </Button>
                    ) : null
                  }
                />
              ) : (
                <Stack gap={3}>
                  <SectionHeader
                    className="px-4"
                    title={past ? 'Pagos registrados' : 'Pagos del mes'}
                    action={
                      <span className="text-ui-10 text-text-secondary">
                        {planner.entries.length === 1
                          ? '1 pago'
                          : `${planner.entries.length} pagos`}
                      </span>
                    }
                  />
                  <Card padding="none" className="overflow-hidden">
                    <div className="flex flex-col divide-y divide-border-subtle">
                      {planner.entries.map((entry) => (
                        <PlannerRow
                          key={entry.key}
                          entry={entry}
                          today={today}
                          categoryColor={categoryColors?.[entry.category]}
                          busy={busyKey === entry.key}
                          disabled={Boolean(busyKey)}
                          onMark={() => markPaid(entry)}
                        />
                      ))}
                    </div>
                  </Card>
                </Stack>
              )}
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}

function PlannerRow({
  entry,
  today,
  categoryColor,
  busy,
  disabled,
  onMark,
}: {
  entry: PlannerEntry;
  today: string;
  categoryColor?: string;
  busy: boolean;
  disabled: boolean;
  onMark: () => void;
}) {
  const detailHref =
    entry.kind === 'recurrence' ? `/recurrentes/${entry.entityId}` : `/cuotas/${entry.entityId}`;
  const href = entry.movementId
    ? `/movimientos?movimiento=${entry.movementId}`
    : detailHref;
  const actionLabel = entry.type === 'income' ? 'Marcar cobrado' : 'Marcar pagado';
  const dateLabel = entry.date === today ? 'Hoy' : formatShortDate(entry.date);

  return (
    <div data-planner-entry={entry.key} className="flex items-center gap-3 px-4 py-3">
      <Link
        href={href}
        aria-label={
          entry.movementId
            ? `Ver movimiento de ${entry.concept} · ${dateLabel}`
            : `Ver detalle de ${entry.concept}`
        }
        className="flex min-w-0 flex-1 items-center gap-3 rounded-lg transition-colors duration-fast hover:bg-surface-sunken focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
      >
        <span
          className={cn(
            'grid h-10 w-10 shrink-0 place-items-center rounded-full',
            entry.status === 'overdue'
              ? 'bg-status-danger-soft text-status-danger-text'
              : entry.status === 'paid'
                ? 'bg-status-positive-soft text-status-positive-text'
                : 'bg-surface-sunken text-text-secondary',
          )}
          aria-hidden="true"
        >
          <Icon
            name={
              entry.type === 'income'
                ? 'arrows'
                : entry.kind === 'recurrence'
                  ? 'clock'
                  : 'calendar'
            }
            size={18}
          />
        </span>

        <span className="min-w-0 flex-1">
          <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5">
            <span className="truncate text-ui-14-strong text-text-primary">{entry.concept}</span>
            <Badge tone={statusTone[entry.status]}>{statusLabel[entry.status]}</Badge>
            {entry.type === 'income' ? <Badge tone="info">Ingreso</Badge> : null}
          </span>
          <span className="flex min-w-0 items-center gap-1.5 truncate text-ui-11 text-text-secondary">
            {categoryColor ? <CategoryDot color={categoryColor} /> : null}
            <span className="truncate">
              {entry.detail} · {entry.accountName}
            </span>
          </span>
        </span>
      </Link>

      <span className="flex shrink-0 flex-col items-end gap-0.5">
        <Amount
          minor={entry.amountMinor}
          currency={entry.currency}
          type={entry.type === 'income' ? 'income' : undefined}
          signed={entry.type === 'income'}
          className="text-ui-14-strong"
        />
        <span
          className={cn(
            'text-ui-10',
            entry.status === 'overdue'
              ? 'font-semibold text-status-danger-text'
              : 'text-text-secondary',
          )}
        >
          {entry.status === 'paid' ? dateLabel : `${dateLabel} · ${statusLabel[entry.status]}`}
        </span>
      </span>

      {entry.actionable ? (
        <Button
          variant="secondary"
          size="sm"
          className="shrink-0"
          loading={busy}
          disabled={disabled}
          aria-label={`${actionLabel}: ${entry.concept}`}
          onClick={onMark}
        >
          {actionLabel}
        </Button>
      ) : null}
    </div>
  );
}
