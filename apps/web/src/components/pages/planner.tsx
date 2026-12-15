'use client';

import Link from 'next/link';
import { formatMinor, shiftPlannerMonth, type PlannerEntry } from '@akari/domain';
import {
  Amount,
  Badge,
  Button,
  Calendar,
  CalendarPanel,
  Card,
  CategoryDot,
  DetailColumns,
  Icon,
  IconButton,
  IconChevronLeft,
  SlidingTabs,
  StatePage,
  cn,
} from '@akari/ui';
import { usePlannerScreen } from '../../hooks/screens/use-planner-screen';
import { ActionLink } from '../action-link';
import { PageLoader } from '../page-loader';
import { PaymentsWeekStrip } from '../payments-week-strip';
import { TickerNumber } from '../ticker-number';
import { PlannedMovementDialog } from '../planned-movement-dialog';
import { formatShortDate } from '../../lib/format';
import {
  plannerDaySectionLabel as daySectionLabel,
  plannerMonthTitle as monthTitle,
  plannerRowPresentation,
  plannerShortMonth as shortMonth,
} from '../../lib/planner-screen';

export function PlannerScreen() {
  const {
    categoryColors,
    isMobile,
    busyKey,
    creatingPlanned,
    setCreatingPlanned,
    editingPlanned,
    setEditingPlanned,
    setSelectedDay,
    setCalendarCurrency,
    today,
    currentMonth,
    month,
    monthLabel,
    monthName,
    past,
    nextMonth,
    canGoPrevious,
    canGoNext,
    planner,
    dayGroups,
    activeCurrency,
    paidCount,
    pendingCount,
    progressPercent,
    activeDay,
    calendarBadges,
    dayEntries,
    daySeries,
    isMinimum,
    nextNet,
    activeAccounts,
    empty,
    noPayments,
    editingPlannedSettled,
    findPlanned,
    goToMonth,
    markPaid,
    unmarkPlanned,
    loading,
  } = usePlannerScreen();

  if (loading) {
    return <PageLoader />;
  }

  return (
    <>
      <DetailColumns
        className="lg:items-start"
        asideClassName="lg:self-stretch"
        mainClassName="lg:flex lg:flex-col lg:self-stretch"
        aside={
          <div
            data-plan-aside
            className="flex flex-col gap-4 self-start lg:sticky lg:top-0 lg:overscroll-contain"
          >
            <div data-hero="planner" className="flex flex-col gap-4">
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
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-ui-9-strong uppercase tracking-overline text-text-secondary">
                          Resultado · {monthName}
                        </span>
                        <Badge tone="neutral">Cerrado</Badge>
                      </div>
                      <TickerNumber
                        value={total.netMinor}
                        format={(minor) =>
                          formatMinor(minor, total.currency, { signed: true })
                        }
                        className="font-tabular text-ui-40-bold-tight text-text-primary xl:text-ui-52-bold-tight"
                      />
                      <p className="text-ui-10 text-text-secondary">
                        Ingresos{' '}
                        {formatMinor(total.incomesMinor, total.currency, { signed: true })} ·
                        Gastos {formatMinor(-total.expensesMinor, total.currency)}
                      </p>
                    </div>
                  ))
                )
              ) : planner.cash.length === 0 ? (
                <p className="text-ui-11 text-text-secondary">Sin movimientos previstos.</p>
              ) : (
                planner.cash.map((cash) => {
                  const series = planner.cashSeries.find(
                    (value) => value.currency === cash.currency,
                  );
                  const min = series?.minimum;
                  const negative = cash.balanceAfterMinor < 0;
                  return (
                    <div
                      key={cash.currency}
                      data-planner-currency={cash.currency}
                      data-planner-cash={cash.currency}
                      className="flex flex-col gap-1"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-ui-9-strong uppercase tracking-overline text-text-secondary">
                          Cierre previsto · {monthName}
                        </span>
                        <Badge tone={negative ? 'negative' : 'positive'}>
                          {negative ? 'Te falta' : 'Te quedan'}
                        </Badge>
                      </div>
                      <TickerNumber
                        value={Math.abs(cash.balanceAfterMinor)}
                        format={(minor) => formatMinor(minor, cash.currency)}
                        className="font-tabular text-ui-40-bold-tight text-text-primary xl:text-ui-52-bold-tight"
                      />
                      {min && min.balanceMinor < 0 ? (
                        <div className="flex items-center justify-between gap-3 text-ui-10 font-semibold text-status-danger-text">
                          <span className="inline-flex items-center gap-1.5">
                            <Icon name="warning" size={16} />
                            Punto más bajo · {formatShortDate(min.date)}
                          </span>
                          <span className="font-tabular">
                            {formatMinor(min.balanceMinor, cash.currency)}
                          </span>
                        </div>
                      ) : null}
                    </div>
                  );
                })
              )}
            </div>

            <Card padding="sm" className="flex flex-col gap-2.5">
              {!past ? (
                <Button
                  variant="secondary"
                  size="sm"
                  className="w-full"
                  icon={<Icon name="add" size={16} />}
                  onClick={() => setCreatingPlanned(true)}
                >
                  Añadir partida
                </Button>
              ) : null}

              {planner.cash.length > 1 ? (
                <SlidingTabs
                  ariaLabel="Divisa del calendario"
                  options={planner.cash.map((cash) => ({
                    value: cash.currency,
                    label: cash.currency,
                  }))}
                  value={activeCurrency}
                  onChange={setCalendarCurrency}
                  size="sm"
                  className="w-full"
                />
              ) : null}

              <CalendarPanel>
                {isMobile ? (
                  <div className="flex flex-col gap-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-ui-9-strong uppercase tracking-overline text-text-secondary">
                        {monthTitle(month)}
                      </span>
                      <div className="flex items-center gap-1">
                        <IconButton
                          size="lg"
                          aria-label="Mes anterior"
                          icon={<IconChevronLeft size={18} />}
                          disabled={!canGoPrevious}
                          onClick={() => goToMonth(shiftPlannerMonth(month, -1))}
                        />
                        <IconButton
                          size="lg"
                          aria-label="Mes siguiente"
                          icon={<IconChevronLeft size={18} className="rotate-180" />}
                          disabled={!canGoNext}
                          onClick={() => goToMonth(nextMonth)}
                        />
                      </div>
                    </div>
                    <PaymentsWeekStrip
                      date={activeDay}
                      todayKey={today}
                      badges={calendarBadges}
                      onSelectDate={setSelectedDay}
                    />
                  </div>
                ) : (
                  <Calendar
                    month={month}
                    onMonthChange={goToMonth}
                    value={activeDay}
                    onSelect={setSelectedDay}
                    dayBadges={calendarBadges}
                    showToday={false}
                  />
                )}
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-ui-9 text-text-secondary">
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2 w-2 rounded-full bg-status-positive" aria-hidden="true" />
                    Cobro
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2 w-2 rounded-full bg-accent-default" aria-hidden="true" />
                    Pago
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2 w-2 rounded-full bg-status-danger" aria-hidden="true" />
                    Saldo negativo
                  </span>
                </div>
                <div className="border-t border-border-subtle pt-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-ui-9-strong uppercase tracking-overline text-text-secondary">
                      {formatShortDate(activeDay)}
                    </span>
                    {isMinimum ? <Badge tone="negative">Punto más bajo</Badge> : null}
                  </div>
                  {dayEntries.length === 0 ? (
                    <p className="mt-1 text-ui-10 text-text-secondary">Sin apuntes.</p>
                  ) : (
                    <div className="mt-1 flex flex-col gap-0.5">
                      {dayEntries.slice(0, 2).map((entry) => (
                        <div
                          key={entry.key}
                          className="flex items-baseline justify-between gap-3 text-ui-10"
                        >
                          <span className="truncate text-text-secondary">{entry.concept}</span>
                          <span className="shrink-0 font-tabular font-semibold">
                            {formatMinor(entry.amountMinor, entry.currency)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                  {daySeries ? (
                    <div className="mt-1 flex items-baseline justify-between gap-3 text-ui-10">
                      <span className="text-text-secondary">Saldo al cerrar el día</span>
                      <span
                        className={cn(
                          'shrink-0 font-tabular font-semibold',
                          daySeries.negative && 'text-status-danger-text',
                        )}
                      >
                        {formatMinor(daySeries.balanceMinor, activeCurrency)}
                      </span>
                    </div>
                  ) : null}
                </div>
              </CalendarPanel>

              {canGoNext ? (
                <Link
                  href={`/pagos/planificacion?mes=${nextMonth}`}
                  className="flex items-center justify-between gap-2 text-ui-10 text-text-secondary hover:text-text-primary"
                >
                  <span>
                    {shortMonth(nextMonth)}
                    {nextNet !== undefined ? (
                      <span className="font-tabular font-semibold text-text-primary">
                        {' · '}
                        {formatMinor(nextNet, activeCurrency, { signed: true })}
                      </span>
                    ) : null}
                  </span>
                  <span className="inline-flex items-center gap-1 font-semibold text-accent-strong">
                    Ver mes
                    <IconChevronLeft size={16} className="rotate-180" />
                  </span>
                </Link>
              ) : null}
            </Card>
          </div>
        }
      >
        <div className="flex min-w-0 flex-col gap-3">
          <div className="flex flex-col gap-2" data-planner-toolbar>
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-ui-22-bold text-text-primary">{monthTitle(month)}</h2>
                <p className="mt-1 text-ui-10 text-text-secondary">
                  {empty
                    ? 'Sin movimientos'
                    : past
                      ? `${planner.entries.length} ${planner.entries.length === 1 ? 'apunte' : 'apuntes'} · mes cerrado`
                      : `${planner.entries.length} ${planner.entries.length === 1 ? 'apunte' : 'apuntes'} · ${pendingCount} por hacer`}
                </p>
              </div>
              <div className="flex items-center gap-1">
                {month !== currentMonth ? (
                  <Button variant="tertiary" size="sm" onClick={() => goToMonth(currentMonth)}>
                    Hoy
                  </Button>
                ) : null}
                <IconButton
                  size="lg"
                  aria-label="Mes anterior"
                  icon={<IconChevronLeft size={18} />}
                  disabled={!canGoPrevious}
                  onClick={() => goToMonth(shiftPlannerMonth(month, -1))}
                />
                <IconButton
                  size="lg"
                  aria-label="Mes siguiente"
                  icon={<IconChevronLeft size={18} className="rotate-180" />}
                  disabled={!canGoNext}
                  onClick={() => goToMonth(nextMonth)}
                />
              </div>
            </div>
            {planner.entries.length > 0 ? (
              <div className="flex items-center gap-2">
                <div
                  role="progressbar"
                  aria-label="Apuntes marcados"
                  aria-valuemin={0}
                  aria-valuemax={planner.entries.length}
                  aria-valuenow={paidCount}
                  className="h-2 flex-1 overflow-hidden rounded-full bg-surface-sunken"
                >
                  <div
                    className={cn(
                      'h-full rounded-full',
                      past ? 'bg-border-strong' : 'bg-status-positive',
                    )}
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>
                <span className="text-ui-10 font-semibold text-text-secondary">
                  {paidCount} de {planner.entries.length}
                </span>
              </div>
            ) : null}
          </div>

          {empty ? (
            <StatePage
              layout="panel"
              type="empty"
              title={
                noPayments
                  ? 'Todavía no hay movimientos previstos'
                  : `Sin movimientos en ${monthLabel.toLowerCase()}`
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
            <div className="flex flex-col gap-4" data-planner-list>
              {dayGroups.map((group) => (
                <section
                  key={group.date}
                  aria-label={daySectionLabel(group.date, today)}
                  className="flex flex-col gap-1.5"
                >
                  <div className="flex items-baseline justify-between gap-3 px-4">
                    <h2 className="text-ui-12-strong text-text-primary">
                      {daySectionLabel(group.date, today)}
                    </h2>
                    <span className="flex items-baseline gap-2 text-ui-10 text-text-secondary">
                      <span>
                        {group.entries.length === 1
                          ? '1 apunte'
                          : `${group.entries.length} apuntes`}
                      </span>
                      {group.totals.length > 0 ? <span aria-hidden="true">·</span> : null}
                      {group.totals.length > 0 ? (
                        <span className="font-tabular text-ui-11-strong text-text-primary">
                          {group.totals.map((total, index) => (
                            <span key={total.currency}>
                              {index > 0 ? ' · ' : null}
                              {formatMinor(total.netMinor, total.currency, { signed: true })}
                            </span>
                          ))}
                        </span>
                      ) : null}
                    </span>
                  </div>
                  <Card padding="none" className="overflow-hidden">
                    <div className="flex flex-col divide-y divide-border-subtle">
                      {group.entries.map((entry) => (
                        <PlannerRow
                          key={entry.key}
                          entry={entry}
                          today={today}
                          categoryColor={categoryColors[entry.category]}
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
                </section>
              ))}
            </div>
          )}
        </div>
      </DetailColumns>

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
    </>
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
  const {
    detailHref,
    movementHref,
    planned,
    paid,
    overdue,
    dateLabel,
    statusText,
    hasLink,
    canToggle,
    checkboxLabel,
    checkboxTitle,
  } = plannerRowPresentation(entry, today);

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
          href={detailHref ?? '/pagos/planificacion'}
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
        {overdue ? (
          <span className="text-ui-10 font-semibold text-status-danger-text">{statusText}</span>
        ) : null}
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
