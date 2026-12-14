'use client';

import { formatMinor } from '@akari/domain';
import {
  Button,
  Calendar,
  CalendarPanel,
  Card,
  DetailColumns,
  Icon,
  IconSliders,
  MOBILE_MEDIA_QUERY,
  Modal,
  SearchField,
  Stack,
  SlidingTabs,
  StatePage,
  useMediaQuery,
} from '@akari/ui';
import { useRef, useState } from 'react';
import { usePaymentsScreen } from '../../hooks/screens/use-payments-screen';
import {
  PAYMENTS_READING_GAP,
  usePaymentsScroll,
} from '../../hooks/layout/use-payments-scroll';
import { TickerNumber } from '../ticker-number';
import { balanceOrZero } from '../../lib/balances';
import { PageLoader } from '../page-loader';
import { InstallmentPlanDialog } from '../installment-plan-dialog';
import { RecurrenceDialog } from '../recurrence-dialog';
import { AccountSelect } from '../account-select';
import { formatFullDayLabel, formatMonthYear } from '../../lib/format';
import type { PaymentsFilter } from '../../lib/payments';
import { PaymentMonthSection, PaymentStatusSection } from '../payment-list';
import { PaymentsWeekStrip } from '../payments-week-strip';

/** Separación entre la cabecera compacta y el pago al que se salta. */
const SCROLL_GAP = PAYMENTS_READING_GAP;
/** Parte del pago que debe verse bajo la cabecera para no mover el scroll. */
const MIN_VISIBLE_PAYMENT = 48;
/**
 * El salto al pago alinea su borde superior 1 px por encima de la línea de
 * lectura para que el redondeo subpíxel del scroll no deje activa la fila
 * anterior en lugar del día pulsado.
 */
const SCROLL_ALIGN = 1;

export function PaymentsScreen() {
  const {
    loading,
    settings,
    activeAccounts,
    filter,
    setFilter,
    accountId,
    setAccountId,
    query,
    setQuery,
    creatingRecurrence,
    setCreatingRecurrence,
    creatingPlan,
    setCreatingPlan,
    leftColumnRef,
    calendarBadges,
    monthly,
    monthGroups,
    pausedEntries,
    completedEntries,
    finishedEntries,
    empty,
    today,
    categoryColors,
  } = usePaymentsScreen();
  const isMobile = useMediaQuery(MOBILE_MEDIA_QUERY);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const calendarRef = useRef<HTMLDivElement>(null);
  const { compactCalendar, visibleDate } = usePaymentsScroll({ isMobile, calendarRef });

  if (loading) {
    return <PageLoader />;
  }

  const hasFilters =
    query.trim().length > 0 || filter !== 'all' || Boolean(accountId);
  const clearFilters = () => {
    setQuery('');
    setFilter('all');
    setAccountId('');
  };

  const activeDate = visibleDate ?? today;
  const visibleMonth = monthGroups.find((group) => group.key === activeDate.slice(0, 7));
  const selectedAccount = accountId
    ? activeAccounts.find((account) => account.id === accountId)
    : undefined;
  const accountFilterField = (
    <AccountSelect
      ariaLabel="Cuenta"
      label="Cuenta"
      variant="field"
      value={accountId}
      onChange={setAccountId}
      accounts={activeAccounts}
      emptyLabel="Todas las cuentas"
      allowEmpty
      showIcon
    />
  );

  const scrollToPaymentDate = (date: string) => {
    const scroller = document.querySelector<HTMLElement>('[data-shell-scroll]');
    if (!scroller) return;
    const row = Array.from(
      document.querySelectorAll<HTMLElement>(
        `[data-payment-month] [data-payment-date="${date}"]`,
      ),
    ).find((element) => element.getBoundingClientRect().width > 0);
    const target =
      row ??
      Array.from(document.querySelectorAll<HTMLElement>('[data-payment-month]')).find(
        (section) => section.dataset.paymentMonth === date.slice(0, 7),
      );
    if (!target) return;
    const header = document.querySelector<HTMLElement>('[data-payments-compact]');
    const headerBottom = header?.getBoundingClientRect().bottom ?? 0;
    const rect = target.getBoundingClientRect();
    // Si el pago ya asoma lo suficiente bajo la cabecera, no se mueve el
    // scroll: hacerlo hacia arriba volvería a mostrar el calendario grande.
    if (row && rect.top < headerBottom && rect.bottom - headerBottom >= MIN_VISIBLE_PAYMENT) {
      return;
    }
    const delta = rect.top - headerBottom - SCROLL_GAP + SCROLL_ALIGN;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    scroller.scrollBy({ top: delta, behavior: reduceMotion ? 'auto' : 'smooth' });
  };

  return (
    <>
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
                <span className="font-bold">
                  {selectedAccount
                    ? `Compromiso mensual de ${selectedAccount.name}`
                    : 'Compromiso mensual'}
                </span>
                <span className="font-normal italic"> · {formatMonthYear()}</span>
              </p>
            </div>

            <Card data-filters-panel padding="sm" className="flex flex-col gap-2.5">
              <div className="hidden md:block">{accountFilterField}</div>
              <SlidingTabs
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

              <div ref={calendarRef}>
                <CalendarPanel data-payments-calendar>
                  <Calendar dayBadges={calendarBadges} showToday={false} />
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
                </CalendarPanel>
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
                hasFilters ? 'No hay pagos que coincidan' : 'Todavía no hay pagos programados'
              }
              description={
                hasFilters
                  ? 'Prueba con otros filtros o límpialos para ver todos los pagos.'
                  : 'Añade una suscripción, una factura o una compra a plazos para verla aquí y en tu calendario.'
              }
              primaryAction={
                hasFilters ? (
                  <Button onClick={clearFilters}>Limpiar filtros</Button>
                ) : (
                  <Button onClick={() => setCreatingRecurrence(true)}>Añadir un pago</Button>
                )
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

      {compactCalendar ? (
        <div
          data-payments-compact
          className="compact-balance-in fixed inset-x-0 top-0 z-20 md:hidden"
        >
          <Card
            padding="md"
            className="relative !rounded-t-none !rounded-b-xl !border-x-0 !border-t-0 elevation-2"
            style={{
              // Igual que en Movimientos: el fondo cubre la barra de estado y la
              // píldora de acciones (h-18 = 72 px); el contenido arranca justo
              // debajo para que los botones no lo tapen.
              paddingTop:
                'calc(env(safe-area-inset-top, 0px) + var(--space-16) + var(--space-2) + var(--space-1))',
            }}
          >
            <h1
              className="absolute left-5 right-0 flex h-18 items-center pr-44 text-ui-18-bold text-text-primary"
              style={{ top: 'env(safe-area-inset-top, 0px)' }}
            >
              <span className="truncate">Pagos</span>
            </h1>
            <div className="flex min-w-0 flex-col items-start">
              <span
                data-payments-compact-date
                className="truncate text-ui-11 font-semibold text-text-secondary"
              >
                {formatFullDayLabel(activeDate)}
              </span>
              <div className="mt-2 flex w-full items-center justify-between gap-3">
                <div
                  data-payments-compact-total
                  className="flex min-w-0 flex-wrap items-baseline gap-x-2"
                >
                  {visibleMonth && visibleMonth.totals.length > 0 ? (
                    visibleMonth.totals.map((total) => (
                      <TickerNumber
                        key={total.currency}
                        value={total.minor}
                        format={(minor) => formatMinor(minor, total.currency)}
                        className="font-tabular text-ui-24-bold text-text-primary"
                      />
                    ))
                  ) : (
                    <span className="text-ui-20-strong text-text-tertiary">—</span>
                  )}
                </div>
                <Button
                  variant="secondary"
                  size="sm"
                  icon={<IconSliders size={18} />}
                  aria-label="Filtros"
                  title="Filtros"
                  onClick={() => setFiltersOpen(true)}
                  className="shrink-0 px-3"
                />
              </div>
              <div className="mt-3 w-full">
                <PaymentsWeekStrip
                  date={activeDate}
                  todayKey={today}
                  badges={calendarBadges}
                  onSelectDate={scrollToPaymentDate}
                />
              </div>
            </div>
          </Card>
        </div>
      ) : null}

      {isMobile ? (
        <Modal
          open={filtersOpen}
          onClose={() => setFiltersOpen(false)}
          title="Filtros"
          footer={
            <Button className="w-full" onClick={() => setFiltersOpen(false)}>
              Ver pagos
            </Button>
          }
        >
          <div className="flex flex-col gap-2.5 pt-1">
            <SearchField
              aria-label="Buscar pagos"
              placeholder="Buscar por concepto"
              showShortcut={false}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              className="w-full !rounded-xl !bg-surface-sunken"
            />
            {accountFilterField}
            <SlidingTabs
              ariaLabel="Tipo de pago"
              options={[
                { value: 'all', label: 'Todo' },
                { value: 'recurrences', label: 'Recurrentes' },
                { value: 'installments', label: 'A plazos' },
              ]}
              value={filter}
              onChange={(value) => setFilter(value as PaymentsFilter)}
            />
            {hasFilters ? (
              <Button variant="tertiary" size="sm" className="w-full" onClick={clearFilters}>
                Limpiar filtros
              </Button>
            ) : null}
          </div>
        </Modal>
      ) : null}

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
    </>
  );
}
