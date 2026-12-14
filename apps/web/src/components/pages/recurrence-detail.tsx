'use client';

import Link from 'next/link';
import { useState } from 'react';
import { formatMinor, frequencyLabel } from '@akari/domain';
import {
  Badge,
  BudgetMeter,
  Button,
  Card,
  CategoryDot,
  DetailColumns,
  DetailField,
  Modal,
  SectionHeader,
  SlidingTabs,
  Stack,
  StatePage,
  cn,
  type SegmentedOption,
} from '@akari/ui';
import {
  useCategoryBudgets,
  useCategoryColors,
  useInstallments,
  useMovements,
  useRecurrenceDetail,
  useRecurrences,
} from '../../hooks';
import { useRecurrenceDetailActions } from '../../hooks/screens/use-recurrence-detail-actions';
import { ActionLink } from '../action-link';
import { BankIcon } from '../bank-icon';
import { DetailRow } from '../detail-row';
import { DetailTabs } from '../detail-tabs';
import { Metric } from '../metric';
import { PageTitle } from '../page-title';
import { PageHeaderResponsive } from '../page-header-responsive';
import { PageLoader } from '../page-loader';
import { PaymentCalendar } from '../payment-calendar';
import { RecurrenceDialog } from '../recurrence-dialog';
import { appTodayKey } from '../../lib/clock';
import {
  buildCategoryMonthSpend,
  buildIncomeMonthTotals,
  buildOtherPaymentsOnDate,
  buildRecurrenceDetailView,
} from '../../lib/recurrence-detail';
import { formatLongDate, formatShortDate } from '../../lib/format';

type RecurrenceTab = 'resumen' | 'historial' | 'dia';

const linkClass = 'text-accent-strong underline-offset-4 hover:underline';

export function RecurrenceDetailScreen({ recurrenceId }: { recurrenceId: string }) {
  const detail = useRecurrenceDetail(recurrenceId);
  const categoryColors = useCategoryColors();
  const today = appTodayKey();
  const actions = useRecurrenceDetailActions({ recurrence: detail?.recurrence, today });
  const accountId = detail?.recurrence.accountId;
  const accountRecurrences = useRecurrences(accountId);
  const accountPlans = useInstallments(accountId);
  const allMovements = useMovements();
  const budgets = useCategoryBudgets();
  const [showAllHistory, setShowAllHistory] = useState(false);
  const [tab, setTab] = useState<RecurrenceTab>('resumen');

  if (detail === undefined) return <PageLoader />;

  if (detail === null) {
    return (
      <StatePage
        layout="panel"
        type="empty"
        title="La recurrencia no existe"
        description="Puede que se haya finalizado o que el enlace ya no sea válido."
        primaryAction={<ActionLink href="/pagos">Volver a pagos</ActionLink>}
      />
    );
  }

  const { recurrence, account, movements } = detail;
  const { registered, registeredTotal, paidWord, entries } = buildRecurrenceDetailView({
    recurrence,
    movements,
    today,
  });
  const otherPayments = buildOtherPaymentsOnDate({
    current: recurrence,
    recurrences: accountRecurrences ?? [],
    plans: accountPlans ?? [],
    date: recurrence.nextDate,
  });
  const monthSpend = buildCategoryMonthSpend({
    movements: allMovements ?? [],
    category: recurrence.category,
    currency: recurrence.currency,
    today,
  });
  const monthIncomeMinor =
    recurrence.type === 'income'
      ? buildIncomeMonthTotals({
          movements: allMovements ?? [],
          accountId: recurrence.accountId,
          currency: recurrence.currency,
          today,
        })
      : 0;
  const monthIncomePercent =
    recurrence.type === 'income' && monthIncomeMinor > 0
      ? Math.round((recurrence.amountMinor / monthIncomeMinor) * 100)
      : null;
  const budgetStatus = budgets?.statuses.find(
    (status) =>
      status.budget.category === recurrence.category &&
      status.budget.currency === recurrence.currency,
  );

  const paymentWord = recurrence.type === 'income' ? 'cobro' : 'pago';
  const paymentsWord = recurrence.type === 'income' ? 'cobros' : 'pagos';
  const history = showAllHistory ? registered : registered.slice(0, 5);
  const currentYear = today.slice(0, 4);
  const registeredThisYear = registered.filter(
    (payment) => payment.date.slice(0, 4) === currentYear,
  );
  const yearTotalMinor = registeredThisYear.reduce((sum, payment) => sum + payment.amountMinor, 0);
  const annualOccurrences =
    recurrence.frequency === 'weekly' ? 52 : recurrence.frequency === 'yearly' ? 1 : 12;
  const annualMinor = recurrence.amountMinor * annualOccurrences;
  const figuresRows = [
    {
      key: 'annual',
      label: recurrence.type === 'income' ? 'Ingreso anual' : 'Coste anual',
      value: formatMinor(annualMinor, recurrence.currency),
    },
    {
      key: 'registered',
      label: recurrence.type === 'income' ? 'Cobros registrados' : 'Pagos registrados',
      value: String(registered.length),
    },
    {
      key: 'year',
      label: recurrence.type === 'income' ? 'Cobrado este año' : 'Pagado este año',
      value: formatMinor(yearTotalMinor, recurrence.currency),
    },
    {
      key: 'average',
      label: recurrence.type === 'income' ? 'Media por cobro' : 'Media por pago',
      value:
        registered.length > 0
          ? formatMinor(Math.round(registeredTotal / registered.length), recurrence.currency)
          : '—',
    },
  ];

  const tabs: Array<SegmentedOption<RecurrenceTab>> = [
    { value: 'resumen', label: 'Resumen' },
    { value: 'historial', label: 'Historial' },
  ];
  if (otherPayments.entries.length > 0) tabs.push({ value: 'dia', label: 'Ese día' });
  const activeTab = tabs.some((option) => option.value === tab) ? tab : 'resumen';

  return (
    <div className="lg:h-full lg:min-h-0">
      <PageTitle title={recurrence.concept} />
      <Stack gap={3} className="lg:h-full lg:min-h-0">
        <div className="lg:hidden">
          <PageHeaderResponsive title={recurrence.concept} />
        </div>
        <section
          aria-label="Importe del pago recurrente"
          className="flex min-w-0 shrink-0 items-center justify-between gap-4 pb-2"
        >
          <p
            className={cn(
              'font-tabular text-ui-40-bold-tight xl:text-ui-52-bold-tight',
              recurrence.type === 'income'
                ? 'text-status-positive-text'
                : 'text-text-primary',
            )}
          >
            {formatMinor(recurrence.amountMinor, recurrence.currency)}
          </p>
        </section>

        <DetailColumns
          className="gap-4 lg:min-h-0 lg:flex-1"
          asideClassName="lg:self-start"
          mainClassName="lg:min-h-0 lg:overflow-y-auto"
          aside={
            <PaymentCalendar
              entries={entries}
              onEdit={() => actions.setEditing(true)}
              emptyMessage="Sin pagos programados para esta recurrencia."
            />
          }
        >
          <Card padding="md" className="flex flex-col gap-3">
            <section
              aria-label={recurrence.paused ? 'Recurrencia en pausa' : 'Próximo pago'}
              className="rounded-xl bg-accent-soft p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex min-w-0 flex-col gap-1">
                  <p className="text-ui-10 font-semibold text-accent-strong">
                    {recurrence.paused ? 'En pausa' : 'Próximo pago'}
                  </p>
                  <p
                    className={cn(
                      'font-tabular text-ui-24-bold',
                      recurrence.type === 'income'
                        ? 'text-status-positive-text'
                        : 'text-text-primary',
                    )}
                  >
                    {formatMinor(recurrence.amountMinor, recurrence.currency)}
                  </p>
                  <p className="text-ui-11 text-text-secondary">
                    {recurrence.paused
                      ? 'Pausada · reanúdala desde Editar'
                      : `${formatLongDate(recurrence.nextDate)}${account ? ` · ${account.name}` : ''}`}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone={recurrence.paused ? 'neutral' : 'positive'}>
                    {recurrence.paused ? 'Pausada' : 'Activa'}
                  </Badge>
                  {recurrence.paused ? null : (
                    <Button size="sm" onClick={actions.openRegister}>
                      {recurrence.type === 'income' ? 'Registrar cobro' : 'Registrar pago'}
                    </Button>
                  )}
                </div>
              </div>
            </section>

            <DetailTabs<RecurrenceTab>
              ariaLabel="Contenido del pago recurrente"
              options={tabs}
              value={activeTab}
              onChange={setTab}
            >
              {activeTab === 'resumen' ? (
                <div className="flex flex-col gap-3">
                  <section
                    aria-label="Identidad de la recurrencia"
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
                        label="Categoría"
                        value={
                          <span className="inline-flex min-w-0 items-center gap-1.5">
                            {categoryColors?.[recurrence.category] ? (
                              <CategoryDot color={categoryColors[recurrence.category]} />
                            ) : null}
                            <span className="truncate">{recurrence.category}</span>
                          </span>
                        }
                      />
                      <DetailField
                        label="Frecuencia"
                        className="col-span-2 md:col-span-1"
                        value={frequencyLabel(recurrence.frequency)}
                      />
                    </div>
                  </section>

                  <div className="grid grid-cols-2 gap-2 md:grid-cols-3">
                    {recurrence.type === 'expense' ? (
                      <>
                        <Metric
                          label={`Gasto de ${recurrence.category} en el mes`}
                          value={formatMinor(monthSpend.currentMinor, recurrence.currency)}
                        />
                        <Metric
                          label="% del gasto del mes"
                          value={monthSpend.percent === null ? '—' : `${monthSpend.percent} %`}
                        />
                        {budgetStatus ? (
                          <Metric label="Presupuesto" value={`${budgetStatus.percent} %`} />
                        ) : null}
                      </>
                    ) : (
                      <>
                        <Metric
                          label="Ingresos del mes"
                          value={formatMinor(monthIncomeMinor, recurrence.currency)}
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

                  {recurrence.type === 'expense' && budgetStatus ? (
                    <BudgetMeter
                      limitMinor={budgetStatus.limitMinor}
                      remainingMinor={budgetStatus.remainingMinor}
                      percent={budgetStatus.percent}
                      state={budgetStatus.state}
                      currency={budgetStatus.budget.currency}
                      periodLabel="este mes"
                    />
                  ) : null}

                  <section className="flex flex-col gap-2.5">
                    <SectionHeader title="En cifras" />
                    <div className="flex flex-col">
                      {figuresRows.map((row) => (
                        <DetailRow key={row.key} label={row.label} value={row.value} />
                      ))}
                    </div>
                  </section>
                </div>
              ) : null}

              {activeTab === 'historial' ? (
                <div className="flex flex-col gap-2.5">
                  {registered.length === 0 ? (
                    <p className="text-ui-12 text-text-secondary">
                      Todavía no hay pagos registrados.
                    </p>
                  ) : (
                    <>
                      <p className="text-ui-11 text-text-secondary">
                        {paidWord}{' '}
                        <span className="font-tabular text-ui-11-strong text-text-primary">
                          {formatMinor(registeredTotal, recurrence.currency)}
                        </span>{' '}
                        · {registered.length}{' '}
                        {registered.length === 1 ? paymentWord : paymentsWord}
                      </p>
                      <div className="flex flex-col">
                        {history.map((payment) => (
                          <DetailRow
                            key={payment.id}
                            label={formatLongDate(payment.date)}
                            value={formatMinor(payment.amountMinor, payment.currency)}
                          />
                        ))}
                      </div>
                      {registered.length > 5 ? (
                        <Button
                          size="sm"
                          variant="tertiary"
                          className="self-start px-0"
                          onClick={() => setShowAllHistory((current) => !current)}
                        >
                          {showAllHistory ? 'Ver menos' : 'Ver todos'}
                        </Button>
                      ) : null}
                    </>
                  )}
                </div>
              ) : null}

              {activeTab === 'dia' ? (
                <div className="flex flex-col gap-2.5">
                  <p className="text-ui-11 text-text-secondary">
                    {otherPayments.entries.length}{' '}
                    {otherPayments.entries.length === 1 ? 'pago' : 'pagos'} más ese día · total{' '}
                    <span className="font-tabular text-ui-11-strong text-text-primary">
                      {formatMinor(otherPayments.totalMinor, recurrence.currency)}
                    </span>
                  </p>
                  <div className="flex flex-col">
                    {otherPayments.entries.map((payment) => (
                      <DetailRow
                        key={payment.id}
                        label={
                          <Link href={payment.href} className={linkClass}>
                            {payment.concept}
                          </Link>
                        }
                        value={formatMinor(payment.amountMinor, payment.currency)}
                      />
                    ))}
                  </div>
                  <p className="text-ui-10 text-text-secondary">
                    Otros pagos programados en la misma cuenta para el{' '}
                    {formatLongDate(recurrence.nextDate)}.
                  </p>
                </div>
              ) : null}
            </DetailTabs>
          </Card>
        </DetailColumns>
      </Stack>

      <RecurrenceDialog
        accounts={account ? [account] : []}
        account={account}
        recurrence={recurrence}
        open={actions.editing}
        onClose={() => actions.setEditing(false)}
        onFinish={() => {
          actions.setEditing(false);
          actions.setConfirmDelete(true);
        }}
        onTogglePause={() => {
          actions.setEditing(false);
          void actions.togglePause();
        }}
      />

      {recurrence.paused ? null : (
        <Modal
          open={actions.confirmRegister}
          onClose={() => actions.setConfirmRegister(false)}
          title={recurrence.type === 'income' ? 'Registrar cobro' : 'Registrar pago'}
          footer={
            <>
              <Button onClick={() => void actions.register()} loading={actions.paying}>
                {recurrence.type === 'income' ? 'Registrar cobro' : 'Registrar pago'}
              </Button>
            </>
          }
        >
          <div className="flex flex-col gap-3">
            <p className="text-ui-13-strong text-text-primary">
              ¿Seguro que quieres registrar{' '}
              {recurrence.type === 'income' ? 'el cobro' : 'el pago'} de{' '}
              {formatMinor(recurrence.amountMinor, recurrence.currency)} correspondiente al{' '}
              {formatLongDate(recurrence.nextDate)}?
            </p>
            <div className="flex flex-col gap-1.5">
              <p className="text-ui-11 text-text-secondary">Fecha del movimiento</p>
              <SlidingTabs
                ariaLabel="Fecha del movimiento"
                options={[
                  { value: 'today', label: `Hoy · ${formatShortDate(today)}` },
                  {
                    value: 'scheduled',
                    label: `Fecha prevista · ${formatShortDate(recurrence.nextDate)}`,
                  },
                ]}
                value={actions.paymentDateMode}
                onChange={(value) => actions.setPaymentDateMode(value as 'today' | 'scheduled')}
              />
            </div>
            <p className="text-ui-12 text-text-secondary">
              Se creará un movimiento en {account?.name ?? 'la cuenta de la recurrencia'} y la
              próxima fecha avanzará según la frecuencia.
            </p>
          </div>
        </Modal>
      )}

      <Modal
        open={actions.confirmDelete}
        onClose={() => actions.setConfirmDelete(false)}
        title="Finalizar recurrencia"
        footer={
          <>
            <Button onClick={() => void actions.remove()} loading={actions.busy}>
              Finalizar
            </Button>
          </>
        }
      >
        «{recurrence.concept}» dejará de aparecer en próximos pagos y avisos. Los movimientos ya
        registrados se conservan en la cuenta.
      </Modal>
    </div>
  );
}
