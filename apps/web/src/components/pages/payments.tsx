'use client';

import { formatMinor } from '@akari/domain';
import {
  Button,
  Calendar,
  Card,
  DetailColumns,
  Icon,
  SectionHeader,
  Stack,
  TabSwitch,
  StatePage,
} from '@akari/ui';
import { usePaymentsScreen } from '../../hooks/screens/use-payments-screen';
import { TickerNumber } from '../ticker-number';
import { balanceOrZero } from '../../lib/balances';
import { PageTitle } from '../page-title';
import { PageHeaderResponsive } from '../page-header-responsive';
import { PageLoader } from '../page-loader';
import { InstallmentPlanDialog } from '../installment-plan-dialog';
import { RecurrenceDialog } from '../recurrence-dialog';
import { formatMonthYear } from '../../lib/format';
import type { PaymentsFilter } from '../../lib/payments';
import { PaymentMonthSection, PaymentStatusSection } from '../payment-list';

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
          <PageHeaderResponsive title="Pagos" />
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
              className="flex flex-col gap-4 self-start lg:sticky lg:top-0 lg:overscroll-contain"
            >
              <div data-hero="payments" className="flex flex-col gap-1">
              <div className="flex flex-wrap items-baseline gap-x-4">
                {balanceOrZero(monthly, settings?.primaryCurrency ?? 'EUR').map((value) => (
                  <TickerNumber
                    key={value.currency}
                    value={value.minor}
                    format={(minor) => formatMinor(minor, value.currency)}
                    className="font-tabular text-ui-40-bold-tight text-text-primary xl:text-ui-52-bold-tight"
                  />
                ))}
              </div>
              <p className="text-ui-13-strong text-text-primary">
                <span className="font-bold">Compromiso mensual</span>
                <span className="font-normal italic"> · {formatMonthYear()}</span>
              </p>
            </div>

            <Card padding="md" className="flex flex-col gap-2.5" data-payments-panel>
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

              <div className="flex flex-col gap-2.5" data-payments-calendar>
                <SectionHeader title="Calendario" />
                <div
                  data-calendar-filter
                  className="rounded-xl border-transparent bg-surface-sunken p-2.5"
                >
                  <Calendar dayBadges={calendarBadges} showToday={false} />
                </div>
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
                {monthGroups.map((group, index) => (
                  <PaymentMonthSection
                    key={group.key}
                    group={group}
                    today={today}
                    categoryColors={categoryColors}
                    priority={index < 2}
                  />
                ))}

                {pausedEntries.length > 0 ? (
                  <PaymentStatusSection
                    title="Pausadas"
                    entries={pausedEntries}
                    today={today}
                    categoryColors={categoryColors}
                  />
                ) : null}

                {completedEntries.length > 0 ? (
                  <PaymentStatusSection
                    title="Completados"
                    entries={completedEntries}
                    today={today}
                    categoryColors={categoryColors}
                  />
                ) : null}

                {finishedEntries.length > 0 ? (
                  <PaymentStatusSection
                    title="Finalizados"
                    entries={finishedEntries}
                    today={today}
                    categoryColors={categoryColors}
                  />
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
