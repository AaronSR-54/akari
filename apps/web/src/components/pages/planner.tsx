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
  usePlannedMovements,
  useRecurrences,
} from '../hooks';
import { useData } from '../providers';
import { ActionLink } from '../action-link';
import { PageTitle } from '../page-title';
import { PageHeaderResponsive } from '../page-header-responsive';
import { PageLoader } from '../page-loader';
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

export function PlannerScreen() {
  const accounts = useAccounts();
  const recurrences = useRecurrences();
  const plans = useInstallments();
  const plannedMovements = usePlannedMovements();
  const movements = useMovements();
  const categoryColors = useCategoryColors();
  const { repositories } = useData();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [creatingPlanned, setCreatingPlanned] = useState(false);
  const [editingPlanned, setEditingPlanned] = useState<PlannedMovement | null>(null);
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

  const planner = useMemo(
    () =>
      buildPlannerMonth({
        today,
        month,
        accounts: accounts ?? [],
        recurrences: recurrences ?? [],
        plans: plans ?? [],
        plannedMovements: plannedMovements ?? [],
        movements: movements ?? [],
      }),
    [today, month, accounts, recurrences, plans, plannedMovements, movements],
  );

  const nextPlanner = useMemo(
    () =>
      buildPlannerMonth({
        today,
        month: nextMonth,
        accounts: accounts ?? [],
        recurrences: recurrences ?? [],
        plans: plans ?? [],
        plannedMovements: plannedMovements ?? [],
        movements: movements ?? [],
      }),
    [today, nextMonth, accounts, recurrences, plans, plannedMovements, movements],
  );

  if (!accounts || !recurrences || !plans || !plannedMovements || !movements) {
    return <PageLoader />;
  }

  const activeAccounts = accounts.filter((account) => !account.archivedAt);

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

  const monthLabel = formatMonthKey(month);
  const monthName = monthLabel.toLowerCase();
  const empty = planner.entries.length === 0;
  const noPayments =
    recurrences.length === 0 && plans.length === 0 && plannedMovements.length === 0;
  const findPlanned = (id: string) =>
    plannedMovements.find((planned) => planned.id === id) ?? null;
  const editingPlannedSettled = editingPlanned
    ? movements.some((movement) => movement.id === plannedMovementMoveId(editingPlanned.id))
    : false;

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

          <div
            data-hero="planner"
            className="flex flex-col gap-3 rounded-xl border border-border-subtle bg-surface-default px-4 py-3"
          >
            {past ? (
              planner.totals.length === 0 ? (
                <p className="text-ui-11 text-text-secondary">Sin pagos previstos.</p>
              ) : (
                planner.totals.map((total) => (
                  <div
                    key={total.currency}
                    data-planner-currency={total.currency}
                    className="flex flex-col gap-0.5"
                  >
                    <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                      <p className="text-ui-11 text-text-secondary">
                        Resultado de<span className="italic"> · {monthLabel}</span>
                      </p>
                      <TickerNumber
                        value={total.netMinor}
                        format={(minor) =>
                          formatMinor(minor, total.currency, { signed: true })
                        }
                        className="font-tabular text-[22px] font-bold leading-none text-text-primary xl:text-[26px]"
                      />
                    </div>
                    <p className="text-ui-10 text-text-tertiary">
                      Gastos {formatMinor(total.expensesMinor, total.currency)} · Ingresos{' '}
                      {formatMinor(total.incomesMinor, total.currency)} · sin convertir divisas
                    </p>
                  </div>
                ))
              )
            ) : planner.cash.length === 0 ? (
              <p className="text-ui-11 text-text-secondary">Sin movimientos previstos.</p>
            ) : (
              planner.cash.map((cash) => {
                const missing = cash.balanceAfterMinor < 0;
                return (
                  <div
                    key={cash.currency}
                    data-planner-currency={cash.currency}
                    data-planner-cash={cash.currency}
                    className="flex flex-col gap-0.5"
                  >
                    <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                      <p className="text-ui-11 text-text-secondary">
                        {missing ? 'Te falta' : 'Te quedan'}
                        <span className="italic"> · {monthLabel}</span>
                      </p>
                      <TickerNumber
                        value={Math.abs(cash.balanceAfterMinor)}
                        format={(minor) => formatMinor(minor, cash.currency)}
                        className="font-tabular text-[22px] font-bold leading-none text-text-primary xl:text-[26px]"
                      />
                    </div>
                    <p className="text-ui-10 text-text-tertiary">
                      Saldo {formatMinor(cash.previousBalanceMinor, cash.currency)}
                      {cash.incomeReceivedMinor > 0 ? (
                        <>
                          {' '}· Ya cobrado{' '}
                          {formatMinor(cash.incomeReceivedMinor, cash.currency)}
                        </>
                      ) : null}{' '}
                      · Cobros pendientes{' '}
                      {formatMinor(cash.pendingIncomesMinor, cash.currency)} · Pagos pendientes{' '}
                      {formatMinor(cash.pendingExpensesMinor, cash.currency)}
                    </p>
                  </div>
                );
              })
            )}
          </div>

          <section aria-label={monthLabel} className="min-w-0">
            <Stack gap={3}>
              <SectionHeader
                title={past ? 'Pagos registrados' : 'Plan del mes'}
                action={
                  <Button
                    variant="secondary"
                    size="sm"
                    icon={<Icon name="add" size={16} />}
                    onClick={() => setCreatingPlanned(true)}
                  >
                    Añadir partida
                  </Button>
                }
              />

              {empty ? (
                <StatePage
                  layout="panel"
                  type="empty"
                  title={
                    noPayments
                      ? 'Todavía no hay movimientos previstos'
                      : `Sin movimientos en ${monthName}`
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
                <Card padding="none" className="overflow-hidden">
                  <div className="hidden grid-cols-[28px_minmax(0,1fr)_150px_92px_110px_32px] items-center gap-3 border-b border-border-subtle px-4 py-2 text-ui-10 text-text-tertiary md:grid">
                    <span aria-hidden="true">
                      <span className="sr-only">Pagado</span>
                    </span>
                    <span>Concepto</span>
                    <span>Categoría</span>
                    <span className="text-right">Fecha</span>
                    <span className="text-right">Importe</span>
                    <span />
                  </div>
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
                        onUnmark={() => unmarkPlanned(entry)}
                        onEdit={() =>
                          setEditingPlanned(
                            entry.kind === 'planned' ? findPlanned(entry.entityId) : null,
                          )
                        }
                      />
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => setCreatingPlanned(true)}
                    className="flex w-full items-center gap-3 border-t border-border-subtle px-4 py-3 text-left text-ui-12 text-text-secondary transition-colors duration-fast hover:bg-surface-sunken focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                  >
                    <span className="grid h-5 w-5 shrink-0 place-items-center rounded-sm border border-border-strong">
                      <Icon name="add" size={16} />
                    </span>
                    Nueva partida
                  </button>
                </Card>
              )}
            </Stack>
          </section>

          {!past && canGoNext ? (
            <div
              data-planner-next-month
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border-subtle bg-surface-subtle px-4 py-3"
            >
              <div className="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-1">
                <span className="text-ui-12-strong text-text-primary">
                  {formatMonthKey(nextMonth)}
                </span>
                {nextPlanner.totals.length === 0 ? (
                  <span className="text-ui-11 text-text-secondary">Sin pagos previstos</span>
                ) : (
                  nextPlanner.totals.map((total) => (
                    <span key={total.currency} className="text-ui-11 text-text-secondary">
                      · Gastos {formatMinor(total.expensesMinor, total.currency)} · Ingresos{' '}
                      {formatMinor(total.incomesMinor, total.currency)} ·{' '}
                      <span className="font-tabular text-ui-12-strong text-text-primary">
                        {formatMinor(total.netMinor, total.currency, { signed: true })}
                      </span>
                    </span>
                  ))
                )}
              </div>
              <Link
                href={`/planificador?mes=${nextMonth}`}
                className="text-ui-11-strong text-accent-strong underline-offset-4 hover:underline"
              >
                Ver mes
              </Link>
            </div>
          ) : null}
        </div>
      </div>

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
  const movementHref = entry.movementId
    ? `/movimientos?movimiento=${entry.movementId}`
    : null;
  const planned = entry.kind === 'planned';
  const paid = entry.status === 'paid';
  const overdue = entry.status === 'overdue';
  const actionLabel = entry.type === 'income' ? 'Marcar cobrado' : 'Marcar pagado';
  const dateLabel = entry.date === today ? 'Hoy' : formatShortDate(entry.date);
  const statusText = plannerStatusLabel(entry);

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

  const concept = (
    <span className="flex min-w-0 flex-col gap-0.5">
      <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5">
        <span
          className={cn(
            'truncate text-ui-14-strong',
            paid ? 'text-text-secondary' : 'text-text-primary',
          )}
        >
          {entry.concept}
        </span>
        {entry.type === 'income' ? <Badge tone="info">Ingreso</Badge> : null}
        {overdue ? <Badge tone="negative">{statusText}</Badge> : null}
        {planned ? <Badge tone="neutral">Partida</Badge> : null}
      </span>
      <span className="truncate text-ui-11 text-text-secondary">
        {entry.accountName} · {entry.detail}
      </span>
    </span>
  );

  const conceptClass =
    'min-w-0 rounded-md text-left transition-colors duration-fast hover:text-accent-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring';

  return (
    <div
      data-planner-entry={entry.key}
      className={cn(
        'grid grid-cols-[28px_minmax(0,1fr)_auto_auto] items-center gap-3 px-3 py-2.5 md:grid-cols-[28px_minmax(0,1fr)_150px_92px_110px_32px] md:px-4',
        paid ? 'bg-surface-subtle/40' : undefined,
      )}
    >
      <PlannerCheck
        checked={paid}
        disabled={disabled || busy || !canToggle}
        label={checkboxLabel}
        title={checkboxTitle}
        onToggle={() => (planned && paid ? onUnmark() : onMark())}
      />

      {movementHref ? (
        <Link
          href={movementHref}
          aria-label={`Ver movimiento de ${entry.concept} · ${dateLabel}`}
          className={conceptClass}
        >
          {concept}
        </Link>
      ) : planned ? (
        <div className={conceptClass}>{concept}</div>
      ) : (
        <Link
          href={detailHref ?? '/planificador'}
          aria-label={`Ver detalle de ${entry.concept}`}
          className={conceptClass}
        >
          {concept}
        </Link>
      )}

      <span className="hidden min-w-0 items-center gap-1.5 md:flex">
        {categoryColor ? <CategoryDot color={categoryColor} /> : null}
        <span className="truncate text-ui-11 text-text-secondary">
          {entry.category || 'Sin categoría'}
        </span>
      </span>

      <span
        className={cn(
          'hidden justify-end text-ui-11 md:flex',
          overdue ? 'font-semibold text-status-danger-text' : 'text-text-secondary',
        )}
      >
        {dateLabel}
      </span>

      <span className="flex flex-col items-end gap-0.5">
        <Amount
          minor={entry.amountMinor}
          currency={entry.currency}
          type={entry.type === 'income' ? 'income' : undefined}
          signed={entry.type === 'income'}
          className="text-ui-14-strong"
        />
        <span
          className={cn(
            'text-ui-10 md:hidden',
            overdue ? 'font-semibold text-status-danger-text' : 'text-text-secondary',
          )}
        >
          {dateLabel}
        </span>
      </span>

      <span className="flex min-h-6 items-center justify-end gap-1">
        {planned && !paid ? (
          <IconButton
            size="sm"
            aria-label={`Editar partida: ${entry.concept}`}
            icon={<Icon name="pencil" size={16} />}
            onClick={onEdit}
            disabled={disabled}
          />
        ) : null}
      </span>
    </div>
  );
}

function PlannerCheck({
  checked,
  disabled,
  label,
  title,
  onToggle,
}: {
  checked: boolean;
  disabled: boolean;
  label: string;
  title?: string;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={label}
      title={title}
      disabled={disabled}
      onClick={onToggle}
      className={cn(
        'grid h-5 w-5 place-items-center rounded-[4px] border transition-colors duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring',
        checked
          ? 'border-text-primary bg-text-primary text-surface-default'
          : disabled
            ? 'border-border-strong bg-surface-default text-transparent opacity-50'
            : 'border-border-strong bg-surface-default text-transparent hover:border-text-secondary',
        disabled ? 'cursor-default' : undefined,
      )}
    >
      <Icon name="check" size={16} />
    </button>
  );
}
