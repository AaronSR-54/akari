'use client';

import { useMemo, useState } from 'react';
import { formatMinor } from '@akari/domain';
import {
  Amount,
  Button,
  Calendar,
  Card,
  Icon,
  SectionHeader,
  TabSwitch,
  cn,
  type CalendarDayBadge,
} from '@akari/ui';
import { appTodayKey } from '../lib/clock';
import { formatLongDate } from '../lib/format';

export type PaymentCalendarStatus = 'paid' | 'pending' | 'overdue';

export type PaymentCalendarEntry = {
  id: string;
  date: string;
  label: string;
  /** Descripción corta para el resumen del día; si falta se usa `label`. */
  concept?: string;
  amountMinor: number;
  currency: string;
  status: PaymentCalendarStatus;
  income?: boolean;
};

const PAGE_SIZE = 6;

const statusLabel: Record<PaymentCalendarStatus, string> = {
  paid: 'Pagado',
  pending: 'Pendiente',
  overdue: 'Vencido',
};

/** Importe para la rejilla: conserva la divisa y omite los céntimos nulos. */
function compactAmount(amountMinor: number, currency: string) {
  return formatMinor(amountMinor, currency).replace(/,00(\u00a0?\s?[€$£¥])$/, '$1');
}

/** Marcadores por día para el calendario: importe y fondo según el estado. */
export function paymentDayBadges(
  entries: PaymentCalendarEntry[],
): Record<string, CalendarDayBadge> {
  const totals = new Map<
    string,
    {
      currencies: Map<string, number>;
      tone: CalendarDayBadge['tone'];
      items: PaymentCalendarEntry[];
    }
  >();
  for (const entry of entries) {
    const current = totals.get(entry.date);
    const tone =
      current?.tone === 'danger' || entry.status === 'overdue'
        ? 'danger'
        : current?.tone === 'accent' || entry.status === 'pending'
          ? 'accent'
          : 'positive';
    const currencies = new Map(current?.currencies ?? []);
    currencies.set(entry.currency, (currencies.get(entry.currency) ?? 0) + entry.amountMinor);
    totals.set(entry.date, {
      currencies,
      tone,
      items: [...(current?.items ?? []), entry],
    });
  }
  const badges: Record<string, CalendarDayBadge> = {};
  for (const [date, total] of totals) {
    badges[date] = {
      label: [...total.currencies.entries()]
        .map(([currency, minor]) => compactAmount(minor, currency))
        .join(' · '),
      ariaLabel: [...total.currencies.entries()]
        .map(([currency, minor]) => formatMinor(minor, currency))
        .join(' · '),
      tone: total.tone,
      details: total.items.map((entry) => ({
        id: entry.id,
        label: entry.concept ?? entry.label,
        value: formatMinor(entry.amountMinor, entry.currency),
      })),
    };
  }
  return badges;
}

export function PaymentCalendar({
  entries,
  onChangeBaseDate,
  emptyMessage,
}: {
  entries: PaymentCalendarEntry[];
  onChangeBaseDate: () => void;
  emptyMessage: string;
}) {
  const sorted = useMemo(
    () => [...entries].sort((a, b) => a.date.localeCompare(b.date)),
    [entries],
  );
  const today = appTodayKey();
  const nextPayment = sorted.find((entry) => entry.status !== 'paid');
  const initialDate = useMemo(() => {
    const currentMonth = today.slice(0, 7);
    const inCurrentMonth = sorted.filter((entry) => entry.date.startsWith(currentMonth));
    if (inCurrentMonth.length > 0) {
      const todayDay = Number(today.slice(8, 10));
      return inCurrentMonth.reduce((closest, entry) => {
        const distance = Math.abs(Number(entry.date.slice(8, 10)) - todayDay);
        const closestDistance = Math.abs(Number(closest.date.slice(8, 10)) - todayDay);
        return distance < closestDistance ? entry : closest;
      }).date;
    }
    return nextPayment?.date ?? sorted.at(-1)?.date ?? today;
  }, [sorted, today, nextPayment]);
  const [view, setView] = useState<'calendar' | 'list'>('calendar');
  const [selectedDate, setSelectedDate] = useState(initialDate);
  const [page, setPage] = useState(0);

  const dayEntries = sorted.filter((entry) => entry.date === selectedDate);
  const pending = useMemo(
    () => sorted.filter((entry) => entry.status !== 'paid'),
    [sorted],
  );
  const history = useMemo(
    () =>
      sorted
        .filter((entry) => entry.status === 'paid')
        .sort((a, b) => b.date.localeCompare(a.date)),
    [sorted],
  );
  const pendingPages = Math.ceil(pending.length / PAGE_SIZE);
  const historyPages = Math.ceil(history.length / PAGE_SIZE);
  const pageCount = Math.max(1, pendingPages + historyPages);
  const safePage = Math.min(page, pageCount - 1);
  const onPending = safePage < pendingPages;
  const phaseEntries = onPending ? pending : history;
  const phasePage = onPending ? safePage : safePage - pendingPages;
  const firstIndex = phasePage * PAGE_SIZE;
  const pageEntries = phaseEntries.slice(firstIndex, firstIndex + PAGE_SIZE);
  const phaseLabel = onPending ? 'Pendientes' : 'Historial';

  const dayBadges = useMemo(() => paymentDayBadges(sorted), [sorted]);

  return (
    <Card padding="md" className="flex h-full flex-col gap-2.5" data-panel="payment-calendar">
      <SectionHeader
        title="Calendario de pagos"
        action={
          <Button
            size="sm"
            variant="tertiary"
            icon={<Icon name="pencil" size={16} />}
            onClick={onChangeBaseDate}
          >
            Cambiar fecha
          </Button>
        }
      />

      <TabSwitch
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

      {sorted.length === 0 ? (
        <p className="py-8 text-center text-ui-11 text-text-secondary">{emptyMessage}</p>
      ) : view === 'calendar' ? (
        <div className="flex flex-col gap-3">
          <Calendar
            value={selectedDate}
            onSelect={setSelectedDate}
            dayBadges={dayBadges}
            showToday={false}
            dense
          />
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
        <div className="flex flex-col gap-2">
          <div className="flex flex-col gap-2">
            {pageEntries.map((entry) => (
              <Card key={entry.id} padding="none" className="overflow-hidden">
                <PaymentRow entry={entry} today={today} />
              </Card>
            ))}
          </div>
          <div className="flex items-center justify-between gap-3 pt-1">
            <span className="text-ui-10 text-text-secondary" data-payment-range>
              {phaseLabel} · {firstIndex + 1}–
              {Math.min(firstIndex + PAGE_SIZE, phaseEntries.length)} de {phaseEntries.length}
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
      )}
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
    <div data-payment-entry={entry.id} className="flex items-center gap-3 px-4 py-3.5">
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
