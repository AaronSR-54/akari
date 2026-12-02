'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useLayoutEffect, useRef, useState } from 'react';
import {
  calculateAccountBalanceAfterMovement,
  calculateAccountBalanceBeforeMovement,
  deleteMovement,
  formatMinor,
  frequencyLabel,
  installmentAmounts,
  installmentDueDate,
  installmentProgress,
  type Movement,
} from '@akari/domain';
import {
  Amount,
  Button,
  Calendar,
  Card,
  CategoryDot,
  DetailColumns,
  DetailField,
  MovementRow,
  SectionHeader,
  Stack,
  StatePage,
  useToast,
  type CalendarDayBadge,
} from '@akari/ui';
import {
  useAccount,
  useAccounts,
  useCategoryBudgets,
  useCategoryColors,
  useGroup,
  useGroupExpense,
  useInstallments,
  useMovement,
  useMovements,
  useRecurrences,
} from '../hooks';
import { useData } from '../providers';
import { MovementDialog } from '../movement-dialog';
import { ActionLink } from '../action-link';
import { BankIcon } from '../bank-icon';
import { PageTitle } from '../page-title';
import { PageHeaderResponsive } from '../page-header-responsive';
import { PageLoader } from '../page-loader';
import { appTodayKey } from '../../lib/clock';
import { CURRENT_USER } from '../../lib/current-user';
import { errorMessage, formatLongDate } from '../../lib/format';

const linkClass = 'text-accent-strong underline-offset-4 hover:underline';

/** Importe compacto para la rejilla: conserva la divisa y omite los céntimos nulos. */
function compactAmount(amountMinor: number, currency: string) {
  return formatMinor(amountMinor, currency).replace(/,00(\u00a0?\s?[€$£¥])$/, '$1');
}

/** Marcadores del calendario con el neto del día y el detalle de sus movimientos. */
function movementDayBadges(
  accountId: string,
  movements: Movement[],
): Record<string, CalendarDayBadge> {
  const grouped = new Map<string, Movement[]>();
  for (const item of movements) {
    if (item.accountId !== accountId) continue;
    grouped.set(item.date, [...(grouped.get(item.date) ?? []), item]);
  }
  const badges: Record<string, CalendarDayBadge> = {};
  for (const [date, items] of grouped) {
    const totals = new Map<string, number>();
    for (const item of items) {
      const signed = item.type === 'income' ? item.amountMinor : -item.amountMinor;
      totals.set(item.currency, (totals.get(item.currency) ?? 0) + signed);
    }
    const label = [...totals.entries()]
      .map(([currency, minor]) => compactAmount(minor, currency))
      .join(' · ');
    const net = [...totals.values()].reduce((sum, minor) => sum + minor, 0);
    badges[date] = {
      label,
      tone: net >= 0 ? 'positive' : 'accent',
      details: items.map((item) => ({
        id: item.id,
        label: item.concept,
        value: formatMinor(
          item.type === 'income' ? item.amountMinor : -item.amountMinor,
          item.currency,
        ),
      })),
    };
  }
  return badges;
}

/** Importe con signo y cifras tabulares para un bloque de detalle. */
function moneyValue(minor: number, currency: string) {
  return <span className="font-tabular">{formatMinor(minor, currency)}</span>;
}

export function MovementDetailScreen({ movementId }: { movementId: string }) {
  const movement = useMovement(movementId);
  const accounts = useAccounts();
  const movements = useMovements();
  const recurrences = useRecurrences();
  const plans = useInstallments();
  const budgets = useCategoryBudgets();
  const account = useAccount(movement?.accountId ?? '');
  const groupExpense = useGroupExpense(movement?.groupExpenseId ?? '');
  const group = useGroup(groupExpense?.groupId ?? '');
  const categoryColors = useCategoryColors();
  const { repositories } = useData();
  const { toast } = useToast();
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busy, setBusy] = useState(false);
  const columnsRef = useRef<HTMLDivElement>(null);

  // Las columnas ocupan el alto disponible de la pantalla: el calendario se
  // estira y el detalle hace scroll por dentro si no cabe.
  useLayoutEffect(() => {
    const columns = columnsRef.current;
    if (!columns) return;
    const scroll = columns.closest<HTMLElement>('[data-shell-scroll]');
    if (!scroll) return;
    const update = () => {
      columns.style.removeProperty('height');
      if (!window.matchMedia('(min-width: 1024px)').matches) return;
      const styles = window.getComputedStyle(scroll);
      const padTop = Number.parseFloat(styles.paddingTop) || 0;
      const padBottom = Number.parseFloat(styles.paddingBottom) || 0;
      const contentTop = scroll.getBoundingClientRect().top + padTop;
      const rowTop = columns.getBoundingClientRect().top - contentTop + scroll.scrollTop;
      const available = Math.max(scroll.clientHeight - padTop - padBottom - rowTop - 16, 0);
      if (available > 0) columns.style.height = `${available}px`;
    };
    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, [confirmDelete, movement?.id]);

  if (movement === undefined || accounts === undefined) return <PageLoader />;

  if (movement === null) {
    return (
      <StatePage
        layout="panel"
        type="empty"
        title="El movimiento no existe"
        description="Puede que se haya eliminado o que el enlace ya no sea válido."
        primaryAction={<ActionLink href="/movimientos">Volver a movimientos</ActionLink>}
      />
    );
  }

  const member = account?.members?.find((candidate) => candidate.id === movement.memberId);
  const balanceAfter =
    account && movements
      ? calculateAccountBalanceAfterMovement(account, movements, movement)
      : null;
  const balanceBefore =
    account && movements
      ? calculateAccountBalanceBeforeMovement(account, movements, movement)
      : null;
  // Solo las recurrencias y los planes marcan el resto del calendario; un
  // movimiento suelto se queda con su propia fecha seleccionada.
  const dayBadges =
    movement.recurrenceId || movement.installmentPlanId
      ? account && movements
        ? movementDayBadges(account.id, movements)
        : {}
      : undefined;

  const sameAccount = account
    ? (movements ?? []).filter(
        (item) => item.accountId === account.id && item.currency === movement.currency,
      )
    : [];
  const dayMovements = sameAccount
    .filter((item) => item.date === movement.date)
    .sort(
      (a, b) => a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id),
    );
  const dayNetMinor = dayMovements.reduce(
    (sum, item) => sum + (item.type === 'income' ? item.amountMinor : -item.amountMinor),
    0,
  );

  const monthKey = movement.date.slice(0, 7);
  const monthMovements = sameAccount.filter(
    (item) => item.type === 'expense' && item.date.slice(0, 7) === monthKey,
  );
  const monthCategoryMinor = monthMovements
    .filter((item) => item.category === movement.category)
    .reduce((sum, item) => sum + item.amountMinor, 0);
  const monthExpenseMinor = monthMovements.reduce((sum, item) => sum + item.amountMinor, 0);
  const monthPercent =
    monthExpenseMinor > 0 ? Math.round((monthCategoryMinor / monthExpenseMinor) * 100) : null;
  const isCurrentMonth = appTodayKey().slice(0, 7) === monthKey;

  const recurrence = recurrences?.find((item) => item.id === movement.recurrenceId);
  const plan = plans?.find((item) => item.id === movement.installmentPlanId);
  const planPosition = plan
    ? installmentAmounts(plan).findIndex((_, index) => installmentDueDate(plan, index) === movement.date)
    : -1;
  const planProgress = plan ? installmentProgress(plan) : null;
  const budgetStatus = budgets?.statuses.find(
    (status) =>
      status.budget.category === movement.category &&
      status.budget.currency === movement.currency,
  );
  const groupMember = group?.members.find((candidate) => candidate.name === CURRENT_USER.name);
  const myShare = groupExpense?.shares.find((share) => share.memberId === groupMember?.id);
  const payer = group?.members.find((candidate) => candidate.id === groupExpense?.payerMemberId);

  const contextFields = [
    monthCategoryMinor > 0 ? (
      <DetailField
        key="month-category"
        label={`Gasto de ${movement.category} en el mes`}
        value={moneyValue(monthCategoryMinor, movement.currency)}
      />
    ) : null,
    monthPercent !== null ? (
      <DetailField key="month-percent" label="% del gasto del mes" value={`${monthPercent} %`} />
    ) : null,
    isCurrentMonth && budgetStatus ? (
      <DetailField
        key="budget"
        label={`Presupuesto de ${movement.category}`}
        value={`${budgetStatus.percent} % · quedan ${formatMinor(
          budgetStatus.remainingMinor,
          budgetStatus.budget.currency,
        )}`}
      />
    ) : null,
    recurrence ? (
      <DetailField
        key="recurrence-next"
        label="Próximo cobro"
        value={
          recurrence.paused ? 'Pausada' : formatLongDate(recurrence.nextDate)
        }
      />
    ) : null,
    recurrence ? (
      <DetailField
        key="recurrence-frequency"
        label="Frecuencia"
        value={frequencyLabel(recurrence.frequency)}
      />
    ) : null,
    planProgress ? (
      <DetailField
        key="plan-installment"
        label="Cuota"
        value={
          planPosition >= 0
            ? `${planPosition + 1} de ${planProgress.total}`
            : `${planProgress.paid} pagadas de ${planProgress.total}`
        }
      />
    ) : null,
    planProgress ? (
      <DetailField
        key="plan-remaining"
        label="Pendiente del plan"
        value={moneyValue(planProgress.remainingAmountMinor, movement.currency)}
      />
    ) : null,
    payer ? <DetailField key="group-payer" label="Pagó" value={payer.name} /> : null,
    myShare ? (
      <DetailField
        key="group-share"
        label="Tu parte"
        value={moneyValue(myShare.amountMinor, groupExpense?.currency ?? movement.currency)}
      />
    ) : null,
  ].filter(Boolean);

  const hasContext = contextFields.length > 0;

  const remove = async () => {
    setBusy(true);
    try {
      await deleteMovement(repositories, movement.id);
      toast({
        title: 'Movimiento eliminado',
        tone: 'success',
        actionLabel: 'Deshacer',
        onAction: () => {
          void repositories.movements.put(movement);
        },
      });
      router.push('/movimientos');
    } catch (error) {
      toast({
        title: 'No se ha podido eliminar',
        description: errorMessage(error, 'Inténtalo de nuevo.'),
        tone: 'error',
      });
      setBusy(false);
      setConfirmDelete(false);
    }
  };

  return (
    <div>
      <PageTitle title={movement.concept} />
      <Stack gap={3}>
        <div className="lg:hidden">
          <PageHeaderResponsive title={movement.concept} />
        </div>
        <section
          aria-label="Importe y acciones"
          className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between lg:gap-6"
        >
          <div className="flex min-w-0 flex-col gap-1.5">
            <Amount
              minor={movement.amountMinor}
              currency={movement.currency}
              type={movement.type}
              signed
              className="text-[40px] font-bold leading-none xl:text-[52px]"
            />
            <p className="text-ui-13-strong text-text-primary">
              <span className="font-bold">
                {movement.type === 'income' ? 'Ingreso' : 'Gasto'}
              </span>
              <span className="font-normal italic">
                {' · '}
                {movement.category}
                {account ? ` · ${account.name}` : ''}
              </span>
            </p>
          </div>

          {confirmDelete ? null : (
            <div className="flex flex-wrap items-center gap-2 lg:justify-end">
              <Button size="sm" variant="secondary" onClick={() => setEditing(true)}>
                Editar
              </Button>
              <Button size="sm" variant="tertiary" onClick={() => setConfirmDelete(true)}>
                Eliminar
              </Button>
            </div>
          )}
        </section>

        {confirmDelete ? (
          <Card padding="md" className="flex flex-col gap-3">
            <SectionHeader title="Eliminar movimiento" />
            <p className="text-ui-12 text-text-secondary">
              El movimiento se eliminará de la cuenta y del listado. Podrás deshacerlo justo
              después.
            </p>
            <div className="flex flex-wrap justify-end gap-2">
              <Button variant="tertiary" onClick={() => setConfirmDelete(false)}>
                Cancelar
              </Button>
              <Button onClick={remove} loading={busy}>
                Eliminar movimiento
              </Button>
            </div>
          </Card>
        ) : (
          <DetailColumns
            className="gap-4"
            rootRef={columnsRef}
            aside={
              <Card padding="md" className="flex h-full min-h-0 flex-col gap-2.5">
                <SectionHeader title="Calendario" />
                <Calendar
                  value={movement.date}
                  showToday={false}
                  dayBadges={dayBadges}
                  dense
                  fill
                />
              </Card>
            }
          >
            <Card padding="md" className="flex h-full min-h-0 flex-col gap-3 overflow-y-auto overscroll-contain">
              <div className="flex flex-col gap-2.5">
                <SectionHeader title="Detalle" />
                <div className="grid grid-cols-2 gap-2 md:grid-cols-3">
                  <DetailField
                    label="Cuenta"
                    value={
                      account ? (
                        <span className="inline-flex min-w-0 items-center gap-1.5">
                          <BankIcon bankId={account.bankId} size={16} />
                          <Link
                            href={`/cuentas/${account.id}`}
                            className="truncate text-accent-strong underline-offset-4 hover:underline"
                          >
                            {account.name}
                          </Link>
                        </span>
                      ) : (
                        '—'
                      )
                    }
                  />
                  <DetailField label="Fecha" value={formatLongDate(movement.date)} />
                  <DetailField
                    label="Tipo"
                    value={movement.type === 'income' ? 'Ingreso' : 'Gasto'}
                  />
                  <DetailField
                    label="Categoría"
                    value={
                      <span className="inline-flex min-w-0 items-center gap-1.5">
                        {categoryColors?.[movement.category] ? (
                          <CategoryDot color={categoryColors[movement.category]} />
                        ) : null}
                        <span className="truncate">{movement.category}</span>
                      </span>
                    }
                  />
                  <DetailField
                    label="Saldo antes"
                    value={balanceBefore ? moneyValue(balanceBefore.minor, balanceBefore.currency) : '—'}
                  />
                  <DetailField
                    label="Saldo después"
                    value={balanceAfter ? moneyValue(balanceAfter.minor, balanceAfter.currency) : '—'}
                  />
                  <DetailField
                    label="Registrado"
                    value={formatLongDate(movement.createdAt.slice(0, 10))}
                  />
                  {member ? <DetailField label="Autor" value={member.name} /> : null}
                </div>
              </div>

              {hasContext || movement.recurrenceId || movement.installmentPlanId || movement.groupExpenseId ? (
                <div className="flex flex-col gap-2.5">
                  <SectionHeader title="Contexto" />
                  <div className="grid grid-cols-2 gap-2 md:grid-cols-3">
                    {movement.recurrenceId ? (
                      <DetailField
                        label="Recurrencia"
                        value={
                          <Link href={`/recurrentes/${movement.recurrenceId}`} className={linkClass}>
                            Ver recurrencia
                          </Link>
                        }
                      />
                    ) : null}
                    {movement.installmentPlanId ? (
                      <DetailField
                        label="Plan de plazos"
                        value={
                          <Link href={`/cuotas/${movement.installmentPlanId}`} className={linkClass}>
                            Ver plan
                          </Link>
                        }
                      />
                    ) : null}
                    {movement.groupExpenseId ? (
                      <DetailField
                        label="Gasto grupal"
                        value={
                          groupExpense ? (
                            <Link href={`/grupos/${groupExpense.groupId}`} className={linkClass}>
                              Ver en el grupo
                            </Link>
                          ) : (
                            '—'
                          )
                        }
                      />
                    ) : null}
                    {contextFields}
                  </div>
                </div>
              ) : null}

              {dayMovements.length > 1 ? (
                <div className="flex flex-col gap-2">
                  <SectionHeader
                    title="Ese día"
                    action={
                      <span className="text-ui-10 text-text-secondary">
                        Neto{' '}
                        <span className="font-tabular text-ui-11-strong text-text-primary">
                          {formatMinor(dayNetMinor, movement.currency, { signed: true })}
                        </span>
                      </span>
                    }
                  />
                  <div className="flex flex-col">
                    {dayMovements.map((item) => (
                      <MovementRow
                        key={item.id}
                        concept={item.concept}
                        category={item.category}
                        categoryColor={categoryColors?.[item.category]}
                        dateLabel={formatLongDate(item.date)}
                        amountMinor={item.amountMinor}
                        currency={item.currency}
                        type={item.type}
                        icon={null}
                        onClick={() => router.push(`/movimientos/${item.id}`)}
                      />
                    ))}
                  </div>
                </div>
              ) : null}

              {movement.note ? (
                <div className="flex flex-col gap-1 rounded-xl bg-surface-sunken p-4">
                  <p className="text-ui-10 text-text-secondary">Nota</p>
                  <p className="whitespace-pre-wrap text-ui-12 text-text-primary">
                    {movement.note}
                  </p>
                </div>
              ) : null}
            </Card>
          </DetailColumns>
        )}
      </Stack>

      <MovementDialog
        accounts={accounts}
        movement={movement}
        open={editing}
        onClose={() => setEditing(false)}
      />
    </div>
  );
}
