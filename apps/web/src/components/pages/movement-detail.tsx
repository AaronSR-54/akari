'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import {
  formatMinor,
  installmentProgress,
} from '@akari/domain';
import {
  Amount,
  Badge,
  BudgetMeter,
  Button,
  Calendar,
  CalendarPanel,
  Card,
  CategoryDot,
  DetailColumns,
  DetailField,
  Icon,
  MovementRow,
  SectionHeader,
  Stack,
  StatePage,
  categoryColorVar,
  cn,
  type SegmentedOption,
} from '@akari/ui';
import {
  useAccount,
  useAccounts,
  useCategoryBudgets,
  useCategoryColors,
  useInstallments,
  useMovement,
  useMovements,
  useRecurrences,
} from '../../hooks';
import { useMovementDetailActions } from '../../hooks/screens/use-movement-detail-actions';
import { MovementDialog } from '../movement-dialog';
import { ActionLink } from '../action-link';
import { BankIcon } from '../bank-icon';
import { DetailRow } from '../detail-row';
import { DetailTabs } from '../detail-tabs';
import { Metric } from '../metric';
import { PageTitle } from '../page-title';
import { PageHeaderResponsive } from '../page-header-responsive';
import { PageLoader } from '../page-loader';
import { appTodayKey } from '../../lib/clock';
import {
  buildMovementDetailStats,
  buildMovementHistory,
  movementDayBadges,
} from '../../lib/movement-detail';
import { formatLongDate, formatCompactDate, formatMonthKey } from '../../lib/format';

type MovementTab = 'resumen' | 'historial' | 'dia';

const linkClass = 'text-accent-strong underline-offset-4 hover:underline';

export function MovementDetailScreen({ movementId }: { movementId: string }) {
  const movement = useMovement(movementId);
  const accounts = useAccounts();
  const movements = useMovements();
  const recurrences = useRecurrences();
  const plans = useInstallments();
  const budgets = useCategoryBudgets();
  const account = useAccount(movement?.accountId ?? '');
  const categoryColors = useCategoryColors();
  const router = useRouter();
  const actions = useMovementDetailActions(movement);
  const [tab, setTab] = useState<MovementTab>('resumen');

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

  const {
    balanceAfter,
    balanceBefore,
    dayMovements,
    monthCategoryMinor,
    monthPercent,
    monthIncomeMinor,
    monthIncomePercent,
    categorySlices,
    isCurrentMonth,
    monthKey,
  } = buildMovementDetailStats({
    account,
    movements,
    movement,
    today: appTodayKey(),
  });

  const dayBadges =
    movement.recurrenceId || movement.installmentPlanId
      ? account
        ? movementDayBadges(account.id, movements ?? [])
        : {}
      : undefined;

  const recurrence = recurrences?.find((item) => item.id === movement.recurrenceId);
  const plan = plans?.find((item) => item.id === movement.installmentPlanId);
  const planProgress = plan ? installmentProgress(plan) : null;
  const budgetStatus = budgets?.statuses.find(
    (status) =>
      status.budget.category === movement.category &&
      status.budget.currency === movement.currency,
  );

  const history = buildMovementHistory({
    movement,
    movements: movements ?? [],
    plan,
  });
  const historyTotal = history.reduce((sum, entry) => sum + entry.amountMinor, 0);
  const historySummary =
    history.length === 0
      ? null
      : recurrence
        ? `${history.length} ${
            history.length === 1
              ? movement.type === 'income'
                ? 'cobro'
                : 'pago'
              : movement.type === 'income'
                ? 'cobros'
                : 'pagos'
          } · ${formatMinor(historyTotal, movement.currency)}`
        : planProgress
          ? `${planProgress.paid} de ${planProgress.total} cuotas · ${formatMinor(
              planProgress.paidAmountMinor,
              movement.currency,
            )} pagados`
          : null;
  const hasHistory = Boolean(movement.recurrenceId || movement.installmentPlanId);
  const historyHref = movement.recurrenceId
    ? `/recurrentes/${movement.recurrenceId}`
    : movement.installmentPlanId
      ? `/cuotas/${movement.installmentPlanId}`
      : null;
  const historyLabel = movement.recurrenceId
    ? 'Ver recurrencia'
    : movement.installmentPlanId
      ? 'Ver plan'
      : null;

  const isIncome = movement.type === 'income';
  const currentMonthLabel = formatMonthKey(monthKey);
  const sliceMax = Math.max(...categorySlices.map((slice) => slice.amountMinor), 1);

  const otherDayMovements = dayMovements.filter((item) => item.id !== movement.id);
  const otherDayNetMinor = otherDayMovements.reduce(
    (sum, item) => sum + (item.type === 'income' ? item.amountMinor : -item.amountMinor),
    0,
  );
  const categoryHistory = (movements ?? [])
    .filter(
      (item) =>
        item.id !== movement.id &&
        item.category === movement.category &&
        item.type === movement.type &&
        item.currency === movement.currency,
    )
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt))
    .slice(0, 3);

  const tabs: Array<SegmentedOption<MovementTab>> = [
    { value: 'resumen', label: 'Resumen' },
    { value: 'historial', label: 'Historial' },
  ];
  if (otherDayMovements.length > 0) tabs.push({ value: 'dia', label: 'Ese día' });
  const activeTab = tabs.some((option) => option.value === tab) ? tab : 'resumen';

  return (
    <div className="lg:h-full lg:min-h-0">
      <PageTitle title={movement.concept} />
      <Stack gap={3} className="lg:h-full lg:min-h-0">
        <div className="lg:hidden">
          <PageHeaderResponsive title={movement.concept} />
        </div>
        <section
          aria-label="Importe del movimiento"
          className="flex min-w-0 shrink-0 items-center justify-between gap-4 pb-2"
        >
          <Amount
            minor={movement.amountMinor}
            currency={movement.currency}
            type={movement.type}
            signed
            className="text-ui-40-bold-tight xl:text-ui-52-bold-tight"
          />
        </section>

        <DetailColumns
          className="gap-4 lg:min-h-0 lg:flex-1"
          asideClassName="lg:self-start"
          mainClassName="lg:min-h-0 lg:overflow-y-auto"
          aside={
            <Card padding="md" className="flex flex-col gap-2.5">
              <SectionHeader
                title="Calendario"
                action={
                  <Button
                    size="sm"
                    variant="tertiary"
                    icon={<Icon name="pencil" size={16} />}
                    onClick={() => actions.setEditing(true)}
                  >
                    Editar
                  </Button>
                }
              />
              <CalendarPanel data-calendar-filter>
                <Calendar
                  value={movement.date}
                  showToday={false}
                  dayBadges={dayBadges}
                />
              </CalendarPanel>
            </Card>
          }
        >
            <Card padding="md" className="flex flex-col gap-3">
              <div className="flex flex-col gap-3">
                <section
                  aria-label="Impacto en la cuenta"
                  className="rounded-xl bg-accent-soft p-4"
                >
                  <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1.15fr)_auto_minmax(0,1fr)] sm:items-stretch">
                    <div className="flex min-w-0 flex-col gap-1 px-2 py-1">
                      <span className="text-ui-10 text-accent-strong">Saldo antes</span>
                      <span className="font-tabular text-ui-20-bold text-text-primary">
                        {balanceBefore
                          ? formatMinor(balanceBefore.minor, balanceBefore.currency)
                          : '—'}
                      </span>
                    </div>

                    <span
                      aria-hidden="true"
                      className="hidden text-ui-13 text-accent-strong sm:grid sm:place-items-center"
                    >
                      →
                    </span>

                    <div className="min-w-0 rounded-lg bg-surface-default px-3 py-2">
                      <span className="block truncate text-ui-10 text-accent-strong">
                        {movement.concept}
                      </span>
                      <Amount
                        minor={movement.amountMinor}
                        currency={movement.currency}
                        type={movement.type}
                        signed
                        className="mt-0.5 block text-ui-20-bold"
                      />
                    </div>

                    <span
                      aria-hidden="true"
                      className="hidden text-ui-13 text-accent-strong sm:grid sm:place-items-center"
                    >
                      →
                    </span>

                    <div className="flex min-w-0 flex-col gap-1 px-2 py-1">
                      <span className="text-ui-10 text-accent-strong">Saldo después</span>
                      <span className="font-tabular text-ui-20-bold text-text-primary">
                        {balanceAfter
                          ? formatMinor(balanceAfter.minor, balanceAfter.currency)
                          : '—'}
                      </span>
                    </div>
                  </div>
                </section>

                <DetailTabs<MovementTab>
                  ariaLabel="Contenido del movimiento"
                  options={tabs}
                  value={activeTab}
                  onChange={setTab}
                >
                  {activeTab === 'resumen' ? (
                    <div className="flex flex-col gap-3">
                      <section
                        aria-label="Identidad del movimiento"
                        className="flex flex-col gap-2.5"
                      >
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
                          <DetailField
                            label="Fecha"
                            value={
                              <>
                                <span className="xl:hidden">
                                  {formatCompactDate(movement.date)}
                                </span>
                                <span className="hidden xl:inline">
                                  {formatLongDate(movement.date)}
                                </span>
                              </>
                            }
                          />
                          <DetailField
                            label="Categoría"
                            className="col-span-2 md:col-span-1"
                            value={
                              <span className="inline-flex min-w-0 items-center gap-1.5">
                                {categoryColors?.[movement.category] ? (
                                  <CategoryDot color={categoryColors[movement.category]} />
                                ) : null}
                                <span className="truncate">{movement.category}</span>
                              </span>
                            }
                          />
                        </div>
                      </section>

                      <div className="grid grid-cols-2 gap-2 md:grid-cols-3">
                        {movement.type === 'expense' ? (
                          <>
                            <Metric
                              label={`Gasto de ${movement.category} en el mes`}
                              value={formatMinor(monthCategoryMinor, movement.currency)}
                            />
                            <Metric
                              label="% del gasto del mes"
                              value={monthPercent === null ? '—' : `${monthPercent} %`}
                            />
                            {isCurrentMonth && budgetStatus ? (
                              <Metric label="Presupuesto" value={`${budgetStatus.percent} %`} />
                            ) : null}
                          </>
                        ) : (
                          <>
                            <Metric
                              label="Ingresos del mes"
                              value={formatMinor(monthIncomeMinor, movement.currency)}
                            />
                            <Metric
                              label="% de los ingresos del mes"
                              value={
                                monthIncomePercent === null ? '—' : `${monthIncomePercent} %`
                              }
                            />
                          </>
                        )}
                      </div>

                      {isCurrentMonth && budgetStatus ? (
                        <BudgetMeter
                          limitMinor={budgetStatus.limitMinor}
                          remainingMinor={budgetStatus.remainingMinor}
                          percent={budgetStatus.percent}
                          state={budgetStatus.state}
                          currency={budgetStatus.budget.currency}
                          periodLabel="este mes"
                        />
                      ) : null}

                      {categorySlices.length > 1 ? (
                        <section className="flex flex-col gap-2.5">
                          <SectionHeader title="Reparto del mes" />
                          <div className="flex flex-col gap-2">
                            {categorySlices.map((slice) => (
                              <CategorySliceBar
                                key={slice.category}
                                label={slice.category}
                                amountMinor={slice.amountMinor}
                                currency={movement.currency}
                                percent={slice.percent}
                                barPercent={(slice.amountMinor / sliceMax) * 100}
                                color={
                                  slice.category === 'Otras categorías'
                                    ? undefined
                                    : categoryColors?.[slice.category]
                                }
                                highlight={slice.category === movement.category}
                              />
                            ))}
                          </div>
                          <p className="text-ui-10 text-text-secondary">
                            {isIncome ? 'Ingresos' : 'Gastos'} por categoría en{' '}
                            {currentMonthLabel.toLocaleLowerCase('es')}.
                          </p>
                        </section>
                      ) : null}

                      {movement.note ? (
                        <div className="flex flex-col gap-1 rounded-xl bg-surface-sunken p-4">
                          <p className="text-ui-10 text-text-secondary">Nota</p>
                          <p className="whitespace-pre-wrap text-ui-12 text-text-primary">
                            {movement.note}
                          </p>
                        </div>
                      ) : null}
                    </div>
                  ) : null}

                  {activeTab === 'historial' ? (
                    <div className="flex flex-col gap-2.5">
                      {hasHistory ? (
                        <>
                          {history.length === 0 ? (
                            <p className="text-ui-12 text-text-secondary">
                              Todavía no hay pagos anteriores.
                            </p>
                          ) : (
                            <>
                              {historySummary ? (
                                <p className="text-ui-11 text-text-secondary">{historySummary}</p>
                              ) : null}
                              <div className="flex flex-col">
                                {history.slice(0, 5).map((entry) => (
                                  <DetailRow
                                    key={entry.id}
                                    label={
                                      <span className="inline-flex flex-wrap items-center gap-2">
                                        {formatLongDate(entry.date)}
                                        {entry.current ? (
                                          <Badge tone="neutral">
                                            {movement.type === 'income' ? 'Este cobro' : 'Este pago'}
                                          </Badge>
                                        ) : null}
                                      </span>
                                    }
                                    value={
                                      <Amount
                                        minor={entry.amountMinor}
                                        currency={entry.currency}
                                        type={entry.type}
                                        signed
                                        className="text-ui-12-strong"
                                      />
                                    }
                                  />
                                ))}
                              </div>
                            </>
                          )}
                          {historyHref && historyLabel ? (
                            <Link href={historyHref} className={linkClass}>
                              {historyLabel}
                            </Link>
                          ) : null}
                        </>
                      ) : categoryHistory.length === 0 ? (
                        <p className="text-ui-12 text-text-secondary">
                          Todavía no hay otros movimientos de {movement.category}.
                        </p>
                      ) : (
                        <>
                          <p className="text-ui-11 text-text-secondary">
                            Últimos movimientos de {movement.category}
                          </p>
                          <div className="flex flex-col">
                            {categoryHistory.map((item) => (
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
                        </>
                      )}
                    </div>
                  ) : null}

                  {activeTab === 'dia' ? (
                    <div className="flex flex-col gap-2.5">
                      <p className="text-ui-11 text-text-secondary">
                        {otherDayMovements.length}{' '}
                        {otherDayMovements.length === 1 ? 'movimiento' : 'movimientos'} más ese
                        día · neto{' '}
                        <span className="font-tabular text-ui-11-strong text-text-primary">
                          {formatMinor(otherDayNetMinor, movement.currency, { signed: true })}
                        </span>
                      </p>
                      <div className="flex flex-col">
                        {otherDayMovements.map((item) => (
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
                </DetailTabs>
              </div>
            </Card>
        </DetailColumns>
      </Stack>

      <MovementDialog
        accounts={accounts}
        movement={movement}
        open={actions.editing}
        onClose={() => actions.setEditing(false)}
        onDeleted={() => router.push('/movimientos')}
      />
    </div>
  );
}

/** Barra del reparto mensual: peso de una categoría sobre el total del mes. */
function CategorySliceBar({
  label,
  amountMinor,
  currency,
  percent,
  barPercent,
  color,
  highlight = false,
}: {
  label: string;
  amountMinor: number;
  currency: string;
  percent: number;
  barPercent: number;
  color?: string | null;
  highlight?: boolean;
}) {
  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-baseline justify-between gap-3">
        <span className="flex min-w-0 items-center gap-1.5">
          <CategoryDot color={color} />
          <span
            className={cn(
              'truncate text-ui-11',
              highlight ? 'text-ui-11-strong text-text-primary' : 'text-text-secondary',
            )}
          >
            {label}
            <span className="text-text-tertiary"> · {percent} %</span>
          </span>
        </span>
        <span className="shrink-0 font-tabular text-ui-12-strong text-text-primary">
          {formatMinor(amountMinor, currency)}
        </span>
      </div>
      <span className="block h-hairline overflow-hidden rounded-full bg-surface-sunken">
        <span
          className="block h-full rounded-full"
          style={{
            width: `${Math.max(barPercent, 0)}%`,
            backgroundColor: `var(${categoryColorVar(color) ?? '--color-border-strong'})`,
          }}
        />
      </span>
    </div>
  );
}
