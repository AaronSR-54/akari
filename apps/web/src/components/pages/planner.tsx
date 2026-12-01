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
            description="El plan de caja del mes: cobros, pagos y partidas puntuales."
            titleAction={
              <ActionLink href="/pagos" variant="secondary">
                Pagos
              </ActionLink>
            }
          />
        </div>
        <div className="mt-2 mb-1 flex items-center justify-between gap-3 md:hidden">
          <h1 className="text-ui-28-bold text-text-primary">Planificador</h1>
          <Link
            href="/pagos"
            className="text-ui-11-strong text-accent-strong underline-offset-4 hover:underline"
          >
            Pagos
          </Link>
        </div>

        <div className="mt-4 grid gap-5 lg:grid-cols-[minmax(0,300px)_minmax(0,1fr)] lg:items-start xl:grid-cols-[minmax(0,340px)_minmax(0,1fr)]">
          <aside className="flex min-w-0 flex-col gap-4 self-start lg:sticky lg:top-0 lg:overscroll-contain lg:pr-1">
            <div data-hero="planner" className="flex flex-col gap-1">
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
                      <p className="text-[13px] font-bold leading-normal text-text-primary">
                        Resultado de<span className="font-normal italic"> · {monthLabel}</span>
                      </p>
                      <TickerNumber
                        value={total.netMinor}
                        format={(minor) =>
                          formatMinor(minor, total.currency, { signed: true })
                        }
                        className="font-tabular text-[40px] font-bold leading-none text-text-primary xl:text-[52px]"
                      />
                      <p className="text-ui-10 text-text-secondary">
                        Gastos {formatMinor(total.expensesMinor, total.currency)} · Ingresos{' '}
                        {formatMinor(total.incomesMinor, total.currency)}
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
                      className="flex flex-col gap-1"
                    >
                      <p className="text-[13px] font-bold leading-normal text-text-primary">
                        {missing ? 'Te falta' : 'Te quedan'}
                        <span className="font-normal italic"> · {monthLabel}</span>
                      </p>
                      <TickerNumber
                        value={Math.abs(cash.balanceAfterMinor)}
                        format={(minor) => formatMinor(minor, cash.currency)}
                        className="font-tabular text-[40px] font-bold leading-none text-text-primary xl:text-[52px]"
                      />
                      <p className="text-ui-10 text-text-secondary">
                        Saldo {formatMinor(cash.previousBalanceMinor, cash.currency)}
                        {cash.incomeReceivedMinor > 0 ? (
                          <>
                            {' '}· Ya cobrado{' '}
                            {formatMinor(cash.incomeReceivedMinor, cash.currency)}
                          </>
                        ) : null}
                      </p>
                      <p className="text-ui-10 text-text-secondary">
                        Cobros pendientes {formatMinor(cash.pendingIncomesMinor, cash.currency)} ·
                        Pagos pendientes {formatMinor(cash.pendingExpensesMinor, cash.currency)}
                      </p>
                    </div>
                  );
                })
              )}
              <p className="text-ui-10 text-text-tertiary">
                {past
                  ? 'Pagado hasta ahora · sin convertir divisas'
                  : 'Saldo de cuentas incluidas · sin convertir divisas'}
              </p>
            </div>

            <Button
              className="w-full"
              icon={<Icon name="add" size={16} />}
              onClick={() => setCreatingPlanned(true)}
            >
              Añadir partida
            </Button>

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
                          Gastos {formatMinor(total.expensesMinor, total.currency)} · Ingresos{' '}
                          {formatMinor(total.incomesMinor, total.currency)}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </Card>
            ) : null}
          </aside>

          <div className="min-w-0">
            <section aria-label={monthLabel} className="flex flex-col gap-1.5">
              <div
                data-planner-toolbar
                className="flex items-center justify-between gap-3 px-4"
              >
                <div className="flex min-w-0 items-baseline gap-2">
                  <h2 className="text-ui-12-strong text-text-primary">{monthLabel}</h2>
                  {empty ? null : (
                    <span className="text-ui-10 text-text-secondary">
                      {planner.entries.length === 1
                        ? '1 apunte'
                        : `${planner.entries.length} apuntes`}
                    </span>
                  )}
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
                </Card>
              )}
            </section>
          </div>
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
          href={detailHref ?? '/planificador'}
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
        <span
          className={cn(
            'text-ui-10',
            overdue ? 'font-semibold text-status-danger-text' : 'text-text-secondary',
          )}
        >
          {dateLabel}
          {overdue ? ` · ${statusText}` : null}
        </span>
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
