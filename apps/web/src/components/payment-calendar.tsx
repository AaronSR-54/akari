'use client';

import { useMemo, useState } from 'react';
import { formatMinor } from '@akari/domain';
import {
  Amount,
  Button,
  Calendar,
  CalendarPanel,
  Card,
  Icon,
  SectionHeader,
  SlidingTabs,
  cn,
} from '@akari/ui';
import { useAnimatedHeight } from '../hooks/layout/use-animated-height';
import { appTodayKey } from '../lib/clock';
import { formatLongDate } from '../lib/format';
import {
  paymentCalendarInitialDate,
  paymentCalendarPage,
  paymentCalendarUpcoming,
  paymentDayBadges,
  type PaymentCalendarEntry,
  type PaymentCalendarStatus,
} from '../lib/payment-calendar';

export type { PaymentCalendarEntry, PaymentCalendarStatus } from '../lib/payment-calendar';
export { paymentDayBadges };

const PAGE_SIZE = 5;

const statusLabel: Record<PaymentCalendarStatus, string> = {
  paid: 'Pagado',
  pending: 'Pendiente',
  overdue: 'Vencido',
};

export function PaymentCalendar({
  entries,
  onEdit,
  emptyMessage,
}: {
  entries: PaymentCalendarEntry[];
  /** Abre la edición del pago recurrente o del plan. */
  onEdit?: () => void;
  emptyMessage: string;
}) {
  const sorted = useMemo(
    () => [...entries].sort((a, b) => a.date.localeCompare(b.date)),
    [entries],
  );
  const today = appTodayKey();
  const initialDate = paymentCalendarInitialDate(sorted, today);
  const [view, setView] = useState<'calendar' | 'list'>('calendar');
  const [selectedDate, setSelectedDate] = useState(initialDate);
  // La lista muestra solo lo que queda por pagar desde hoy: lo ya pasado se
  // consulta en el calendario, que conserva los pagos realizados y los vencidos.
  const upcoming = paymentCalendarUpcoming(sorted, today);
  const [page, setPage] = useState(0);

  const dayEntries = sorted.filter((entry) => entry.date === selectedDate);
  const { pageCount, safePage, firstIndex, entries: pageEntries } = paymentCalendarPage(
    upcoming,
    page,
    PAGE_SIZE,
  );

  const dayBadges = useMemo(() => paymentDayBadges(sorted), [sorted]);
  const { contentRef, height } = useAnimatedHeight();

  return (
    <Card padding="md" className="flex h-full flex-col gap-2.5" data-panel="payment-calendar">
      <SectionHeader
        title="Calendario de pagos"
        action={
          onEdit ? (
            <Button
              size="sm"
              variant="tertiary"
              icon={<Icon name="pencil" size={16} />}
              onClick={onEdit}
            >
              Editar
            </Button>
          ) : undefined
        }
      />

      <SlidingTabs
        ariaLabel="Vista del calendario de pagos"
        className="w-full"
        options={[
          { value: 'calendar', label: 'Calendario' },
          { value: 'list', label: 'Lista' },
        ]}
        value={view}
        onChange={(value) => {
          setView(value as 'calendar' | 'list');
          setPage(0);
        }}
      />

      <div
        data-animated-height
        className="overflow-hidden transition-[height] duration-slow ease-out motion-reduce:transition-none"
        style={height === undefined ? undefined : { height }}
      >
        <div ref={contentRef}>
          {sorted.length === 0 ? (
            <p className="py-8 text-center text-ui-11 text-text-secondary">{emptyMessage}</p>
          ) : view === 'calendar' ? (
            <div className="flex flex-col gap-3">
              <CalendarPanel data-calendar-filter>
                <Calendar
                  value={selectedDate}
                  onSelect={setSelectedDate}
                  dayBadges={dayBadges}
                  showToday={false}
                />
              </CalendarPanel>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-ui-10 text-text-secondary">
                <LegendDot className="bg-status-positive" label="Pagado" />
                <LegendDot className="bg-accent-default" label="Pendiente" />
                <LegendDot className="bg-status-danger" label="Vencido" />
              </div>
              {selectedDate ? (
                <DaySummary date={selectedDate} entries={dayEntries} />
              ) : (
                <p className="rounded-xl bg-status-positive-soft px-4 py-3 text-ui-11 text-status-positive-text">
                  Todos los pagos están hechos.
                </p>
              )}
            </div>
          ) : (
            upcoming.length === 0 ? (
              <p className="py-4 text-center text-ui-11 text-text-secondary">
                No quedan pagos pendientes. Consulta el calendario para ver los ya realizados.
              </p>
            ) : (
              <div className="flex flex-col gap-2">
                {pageEntries.map((entry) => (
                  <Card key={entry.id} padding="none" className="overflow-hidden">
                    <PaymentRow entry={entry} today={today} />
                  </Card>
                ))}
                <div className="flex items-center justify-between gap-3 pt-1">
                  <span className="text-ui-10 text-text-secondary" data-payment-range>
                    Pagos {firstIndex + 1}–{Math.min(firstIndex + PAGE_SIZE, upcoming.length)} de{' '}
                    {upcoming.length}
                  </span>
                  <div className="flex items-center gap-1">
                    <Button
                      size="sm"
                      variant="tertiary"
                      disabled={safePage === 0}
                      onClick={() => setPage((current) => Math.max(0, current - 1))}
                    >
                      Anterior
                    </Button>
                    <Button
                      size="sm"
                      variant="tertiary"
                      disabled={safePage >= pageCount - 1}
                      onClick={() => setPage((current) => Math.min(pageCount - 1, current + 1))}
                    >
                      Siguiente
                    </Button>
                  </div>
                </div>
              </div>
            )
          )}
        </div>
      </div>
    </Card>
  );
}

function LegendDot({ className, label }: { className: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className={cn('h-2 w-2 rounded-full', className)} aria-hidden="true" />
      {label}
    </span>
  );
}

function DaySummary({ date, entries }: { date: string; entries: PaymentCalendarEntry[] }) {
  return (
    <div data-day-summary className="flex flex-col gap-1 rounded-xl bg-surface-sunken px-4 py-2">
      <div className="flex items-center justify-between gap-3">
        <p className="text-ui-11-strong text-text-primary">{formatLongDate(date)}</p>
        {entries.length > 0 ? (
          <span className="text-ui-10 text-text-secondary">
            {entries.length === 1 ? '1 pago' : `${entries.length} pagos`}
          </span>
        ) : null}
      </div>
      {entries.length === 0 ? (
        <p className="text-ui-10 text-text-secondary">Sin pagos este día.</p>
      ) : (
        entries.map((entry) => (
          <div key={entry.id} className="flex items-center justify-between gap-3">
            <span className="min-w-0 truncate text-ui-11 text-text-secondary">
              {entry.concept ?? entry.label}
            </span>
            <span
              className={cn(
                'shrink-0 font-tabular text-ui-12-strong',
                entry.status === 'paid' ? 'text-status-positive-text' : '',
                entry.status === 'overdue' ? 'text-status-danger-text' : '',
                entry.status === 'pending' ? 'text-accent-strong' : '',
              )}
            >
              {formatMinor(entry.amountMinor, entry.currency)}
            </span>
          </div>
        ))
      )}
    </div>
  );
}

function PaymentRow({ entry, today }: { entry: PaymentCalendarEntry; today: string }) {
  const paid = entry.status === 'paid';
  const overdue = entry.status === 'overdue';
  const dateLabel = entry.date === today ? 'Hoy' : formatLongDate(entry.date);
  return (
    <div data-payment-entry={entry.id} className="flex items-center gap-3 px-4 py-3">
      <span
        className={cn(
          'grid h-9 w-9 shrink-0 place-items-center rounded-full',
          overdue
            ? 'bg-status-danger-soft text-status-danger-text'
            : paid
              ? 'bg-status-positive-soft text-status-positive-text'
              : 'bg-surface-sunken text-text-secondary',
        )}
        aria-hidden="true"
      >
        <Icon name={overdue ? 'warning' : paid ? 'calendar' : 'clock'} size={18} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-ui-13-strong text-text-primary">
          {entry.concept ?? entry.label}
        </span>
        <span className="block truncate text-ui-11 text-text-secondary">
          {dateLabel} ·{' '}
          <span className="inline-flex items-center gap-1.5 align-middle">
            <span
              className={cn(
                'h-1.5 w-1.5 rounded-full',
                overdue
                  ? 'bg-status-danger'
                  : paid
                    ? 'bg-status-positive'
                    : 'bg-accent-default',
              )}
              aria-hidden="true"
            />
            {statusLabel[entry.status]}
          </span>
        </span>
      </span>
      <Amount
        minor={entry.amountMinor}
        currency={entry.currency}
        type={entry.income ? 'income' : undefined}
        signed={entry.income}
        className="shrink-0 whitespace-nowrap text-right text-ui-14-strong"
      />
    </div>
  );
}
