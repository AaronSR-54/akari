'use client';

import { useMemo, useState } from 'react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { formatMinor } from '@akari/domain';
import {
  Badge,
  Button,
  Calendar,
  Card,
  Icon,
  SectionHeader,
  SegmentedControl,
  cn,
  type CalendarDayBadge,
} from '@akari/ui';
import { appTodayKey } from '../lib/clock';
import { formatLongDate, formatShortDate, parseDateOnly } from '../lib/format';

export type PaymentCalendarStatus = 'paid' | 'pending' | 'overdue';

export type PaymentCalendarEntry = {
  id: string;
  date: string;
  label: string;
  amountMinor: number;
  currency: string;
  status: PaymentCalendarStatus;
};

const PAGE_SIZE = 8;

const statusLabel: Record<PaymentCalendarStatus, string> = {
  paid: 'Pagado',
  pending: 'Pendiente',
  overdue: 'Vencido',
};

const statusTone = {
  paid: 'positive',
  pending: 'neutral',
  overdue: 'negative',
} as const;

function compactAmount(amountMinor: number, currency: string) {
  return formatMinor(amountMinor, currency)
    .replace(/\s?[€$£¥]/g, '')
    .replace(/\u00a0/g, '')
    .trim();
}

function monthKey(date: string) {
  return date.slice(0, 7);
}

function monthLabel(key: string) {
  const label = format(parseDateOnly(`${key}-01`), "MMMM 'de' yyyy", { locale: es });
  return label.charAt(0).toUpperCase() + label.slice(1);
}

export function PaymentCalendar({
  entries,
  baseDate,
  baseDateLabel,
  onChangeBaseDate,
  emptyMessage,
}: {
  entries: PaymentCalendarEntry[];
  baseDate: string;
  baseDateLabel: string;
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
  const [visible, setVisible] = useState(PAGE_SIZE);

  const dayEntries = sorted.filter((entry) => entry.date === selectedDate);
  const shown = sorted.slice(0, visible);
  const groups = useMemo(() => {
    const map = new Map<string, PaymentCalendarEntry[]>();
    for (const entry of shown) {
      const key = monthKey(entry.date);
      map.set(key, [...(map.get(key) ?? []), entry]);
    }
    return [...map.entries()];
  }, [shown]);

  const dayBadges = useMemo(() => {
    const totals = new Map<string, { minor: number; currency: string; tone: CalendarDayBadge['tone'] }>();
    for (const entry of sorted) {
      const current = totals.get(entry.date);
      const tone =
        current?.tone === 'danger' || entry.status === 'overdue'
          ? 'danger'
          : current?.tone === 'accent' || entry.status === 'pending'
            ? 'accent'
            : 'positive';
      totals.set(entry.date, {
        minor: (current?.minor ?? 0) + entry.amountMinor,
        currency: entry.currency,
        tone,
      });
    }
    const badges: Record<string, CalendarDayBadge> = {};
    for (const [date, total] of totals) {
      badges[date] = {
        label: compactAmount(total.minor, total.currency),
        tone: total.tone,
      };
    }
    return badges;
  }, [sorted]);

  return (
    <Card padding="md" className="flex flex-col gap-2.5" data-panel="payment-calendar">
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

      <div className="flex flex-wrap items-center justify-between gap-2">
        <SegmentedControl
          ariaLabel="Vista del calendario de pagos"
          options={[
            { value: 'calendar', label: 'Calendario' },
            { value: 'list', label: 'Lista' },
          ]}
          value={view}
          onChange={(value) => setView(value as 'calendar' | 'list')}
          size="sm"
        />
        <span className="text-ui-10 text-text-secondary">
          {baseDateLabel}: <span className="text-text-primary">{formatLongDate(baseDate)}</span>
        </span>
      </div>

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
        <div className="flex flex-col gap-4">
          {groups.map(([key, monthEntries]) => (
            <section key={key} className="flex flex-col gap-1.5" aria-label={monthLabel(key)}>
              <h2 className="px-1 text-ui-10-strong uppercase tracking-wide text-text-tertiary">
                {monthLabel(key)}
              </h2>
              <div className="flex flex-col divide-y divide-border-subtle">
                {monthEntries.map((entry) => (
                  <PaymentRow key={entry.id} entry={entry} today={today} />
                ))}
              </div>
            </section>
          ))}
          {visible < sorted.length ? (
            <Button
              variant="secondary"
              size="sm"
              className="w-full"
              onClick={() => setVisible((current) => current + PAGE_SIZE)}
            >
              Ver más pagos
            </Button>
          ) : null}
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
    <div className="flex flex-col gap-1 rounded-xl bg-surface-sunken px-4 py-2">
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
            <span className="min-w-0 truncate text-ui-11 text-text-secondary">{entry.label}</span>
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
  return (
    <div
      data-payment-entry={entry.id}
      className={cn(
        '-mx-2 flex items-center gap-3 rounded-lg px-2 py-2.5',
        paid && 'bg-status-positive-soft/50',
        overdue && 'bg-status-danger-soft/50',
      )}
    >
      <div className="flex h-9 w-9 shrink-0 flex-col items-center justify-center rounded-lg bg-surface-default ring-1 ring-border-subtle">
        <span className="text-ui-12-strong leading-none text-text-primary">
          {parseDateOnly(entry.date).getDate()}
        </span>
        <span className="text-ui-8 uppercase leading-tight text-text-tertiary">
          {formatShortDate(entry.date).replace(/^\d+\s*/, '')}
        </span>
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-ui-12-strong text-text-primary">{entry.label}</p>
        <p className="text-ui-10 text-text-secondary">
          {entry.date === today
            ? 'Hoy'
            : entry.date < today && !paid
              ? `Venció el ${formatLongDate(entry.date)}`
              : formatLongDate(entry.date)}
        </p>
      </div>
      <div className="flex shrink-0 flex-col items-end gap-0.5">
        <span
          className={cn(
            'font-tabular text-ui-12-strong',
            paid ? 'text-status-positive-text' : overdue ? 'text-status-danger-text' : 'text-text-primary',
          )}
        >
          {formatMinor(entry.amountMinor, entry.currency)}
        </span>
        <Badge tone={statusTone[entry.status]}>{statusLabel[entry.status]}</Badge>
      </div>
    </div>
  );
}
