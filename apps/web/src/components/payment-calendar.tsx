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
  SegmentedControl,
  cn,
} from '@akari/ui';
import { appTodayKey } from '../lib/clock';
import { formatLongDate } from '../lib/format';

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
  paid: 'Pagada',
  pending: 'Pendiente',
  overdue: 'Vencida',
};

const statusTone: Record<PaymentCalendarStatus, 'positive' | 'neutral' | 'negative'> = {
  paid: 'positive',
  pending: 'neutral',
  overdue: 'negative',
};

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
  const initialDate =
    sorted.find((entry) => entry.status !== 'paid')?.date ?? sorted.at(-1)?.date ?? appTodayKey();
  const [view, setView] = useState<'list' | 'calendar'>('list');
  const [page, setPage] = useState(0);
  const [selectedDate, setSelectedDate] = useState(initialDate);

  const pageCount = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
  const safePage = Math.min(page, pageCount - 1);
  const firstIndex = safePage * PAGE_SIZE;
  const visible = sorted.slice(firstIndex, firstIndex + PAGE_SIZE);
  const dayEntries = sorted.filter((entry) => entry.date === selectedDate);

  const dayBadges = useMemo(() => {
    const totals = new Map<string, { minor: number; currency: string; danger: boolean }>();
    for (const entry of sorted) {
      const current = totals.get(entry.date);
      totals.set(entry.date, {
        minor: (current?.minor ?? 0) + entry.amountMinor,
        currency: entry.currency,
        danger: (current?.danger ?? false) || entry.status === 'overdue',
      });
    }
    const badges: Record<string, { label: string; tone?: 'positive' | 'danger' }> = {};
    for (const [date, total] of totals) {
      badges[date] = {
        label: compactAmount(total.minor, total.currency),
        tone: total.danger ? 'danger' : 'positive',
      };
    }
    return badges;
  }, [sorted]);

  return (
    <Card padding="md" className="flex flex-col gap-3" data-panel="payment-calendar">
      <SectionHeader
        title="Calendario de pagos"
        action={
          <Button
            size="sm"
            variant="secondary"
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
            { value: 'list', label: 'Lista' },
            { value: 'calendar', label: 'Calendario' },
          ]}
          value={view}
          onChange={(value) => setView(value as 'list' | 'calendar')}
          size="sm"
        />
        <span className="text-ui-10 text-text-secondary">
          {baseDateLabel}: {formatLongDate(baseDate)}
        </span>
      </div>

      {sorted.length === 0 ? (
        <p className="py-6 text-center text-ui-11 text-text-secondary">{emptyMessage}</p>
      ) : view === 'list' ? (
        <>
          <div className="flex flex-col divide-y divide-border-subtle">
            {visible.map((entry) => (
              <PaymentRow key={entry.id} entry={entry} />
            ))}
          </div>
          <div className="flex items-center justify-between gap-3 pt-1">
            <span className="text-ui-10 text-text-secondary" data-payment-range>
              {firstIndex + 1}–{Math.min(firstIndex + PAGE_SIZE, sorted.length)} de {sorted.length}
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
        </>
      ) : (
        <>
          <Calendar
            value={selectedDate}
            onSelect={setSelectedDate}
            dayBadges={dayBadges}
            showToday
          />
          <p className="text-ui-10 text-text-secondary">
            Los importes en verde son pagos; en rojo, vencidos.
          </p>
          <div className="flex flex-col gap-1 rounded-xl bg-surface-sunken px-3 py-2.5">
            <p className="text-ui-11-strong text-text-primary">{formatLongDate(selectedDate)}</p>
            {dayEntries.length === 0 ? (
              <p className="text-ui-10 text-text-secondary">Sin pagos este día.</p>
            ) : (
              dayEntries.map((entry) => (
                <div key={entry.id} className="flex items-center justify-between gap-3">
                  <span className="truncate text-ui-11 text-text-secondary">{entry.label}</span>
                  <span
                    className={cn(
                      'font-tabular text-ui-12-strong',
                      entry.status === 'overdue'
                        ? 'text-status-danger-text'
                        : 'text-status-positive-text',
                    )}
                  >
                    {formatMinor(entry.amountMinor, entry.currency)}
                  </span>
                </div>
              ))
            )}
          </div>
        </>
      )}
    </Card>
  );
}

function PaymentRow({ entry }: { entry: PaymentCalendarEntry }) {
  return (
    <div
      data-payment-entry={entry.id}
      className="flex items-center justify-between gap-3 py-2.5"
    >
      <div className="min-w-0">
        <p className="truncate text-ui-12-strong text-text-primary">{entry.label}</p>
        <p className="text-ui-10 text-text-secondary">{formatLongDate(entry.date)}</p>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <span
          className={cn(
            'font-tabular text-ui-12-strong',
            entry.status === 'overdue'
              ? 'text-status-danger-text'
              : 'text-status-positive-text',
          )}
        >
          {formatMinor(entry.amountMinor, entry.currency)}
        </span>
        <Badge tone={statusTone[entry.status]}>{statusLabel[entry.status]}</Badge>
      </div>
    </div>
  );
}
