'use client';

import { useMemo, useState } from 'react';
import { formatMinor } from '@akari/domain';
import {
  Badge,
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

const PAGE_SIZE = 6;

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
        <TabSwitch
          ariaLabel="Vista del calendario de pagos"
          className="min-w-[200px] flex-1"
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
        <div className="flex flex-col gap-2">
          <div className="flex flex-col divide-y divide-border-subtle">
            {pageEntries.map((entry) => (
              <PaymentRow key={entry.id} entry={entry} today={today} />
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
