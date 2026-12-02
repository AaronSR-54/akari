'use client';

import Link from 'next/link';
import { formatMinor } from '@akari/domain';
import {
  Amount,
  Badge,
  Button,
  Calendar,
  Card,
  CategoryDot,
  DetailColumns,
  Icon,
  IconChevronLeft,
  SectionHeader,
  Stack,
  TabSwitch,
  StatePage,
  cn,
} from '@akari/ui';
import { usePaymentsScreen } from '../hooks/use-payments-screen';
import { TickerNumber } from '../ticker-number';
import { balanceOrZero } from '../../lib/balances';
import { PageTitle } from '../page-title';
import { PageHeaderResponsive } from '../page-header-responsive';
import { PageLoader } from '../page-loader';
import { InstallmentPlanDialog } from '../installment-plan-dialog';
import { RecurrenceDialog } from '../recurrence-dialog';
import { formatMonthYear, formatLongDate } from '../../lib/format';
import type { PaymentEntry, PaymentsFilter } from '../../lib/payments';

export function PaymentsScreen() {
  const {
    loading,
    settings,
    activeAccounts,
    filter,
    setFilter,
    creatingRecurrence,
    setCreatingRecurrence,
    creatingPlan,
    setCreatingPlan,
    leftColumnRef,
    calendarBadges,
    entries,
    monthly,
    monthGroups,
    pausedEntries,
    completedEntries,
    finishedEntries,
    empty,
    today,
    categoryColors,
  } = usePaymentsScreen();

  if (loading) {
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
          />
        </div>
        <div className="mt-2 mb-1 flex items-center justify-between gap-3 md:hidden">
          <h1 className="text-ui-28-bold text-text-primary">Pagos</h1>
        </div>

        <DetailColumns
          className="lg:items-start"
          asideClassName="lg:self-stretch"
          mainClassName="lg:flex lg:flex-col lg:self-stretch"
          aside={
            <div
              ref={leftColumnRef}
              data-payments-aside
              className="flex flex-col gap-4 self-start lg:sticky lg:top-0 lg:overscroll-contain lg:pr-1"
            >
              <div data-hero="payments" className="flex flex-col gap-1">
              <p className="text-[13px] font-bold leading-normal text-text-primary">
                Compromiso mensual
                <span className="font-normal italic"> · {formatMonthYear()}</span>
              </p>
              <div className="flex flex-wrap items-baseline gap-x-4">
                {balanceOrZero(monthly, settings?.primaryCurrency ?? 'EUR').map((value) => (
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
          }
        >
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
        </DetailColumns>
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
      aria-label={`Ver detalle de ${entry.concept} · ${formatLongDate(entry.date)}`}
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
                : `${entry.date === today ? 'Hoy' : formatLongDate(entry.date)}${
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
