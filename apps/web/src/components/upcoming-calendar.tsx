'use client';

import { useMemo, useState } from 'react';
import {
  formatMinor,
  frequencyLabel,
  nextInstallment,
  type InstallmentPlan,
  type Recurrence,
} from '@akari/domain';
import { Calendar, cn } from '@akari/ui';
import { formatLongDate, formatShortDate } from '../lib/format';
import { paymentDayBadges, type PaymentCalendarEntry } from '../lib/payment-calendar';
import {
  buildUpcomingEntries,
  buildUpcomingMonthEntries,
  type UpcomingEntry,
} from '../lib/upcoming';

const statusLabel: Record<PaymentCalendarEntry['status'], string> = {
  paid: 'Pagado',
  pending: 'Pendiente',
  overdue: 'Vencido',
};

const statusDot: Record<PaymentCalendarEntry['status'], string> = {
  paid: 'bg-status-positive',
  pending: 'bg-accent-default',
  overdue: 'bg-status-danger',
};

const statusText: Record<PaymentCalendarEntry['status'], string> = {
  paid: 'text-status-positive-text',
  pending: 'text-accent-strong',
  overdue: 'text-status-danger-text',
};

function entryAmount(entry: UpcomingEntry): { minor: number; currency: string } {
  if (entry.kind === 'plan') {
    const next = nextInstallment(entry.plan);
    return { minor: next?.amountMinor ?? 0, currency: entry.plan.currency };
  }
  return { minor: entry.recurrence.amountMinor, currency: entry.recurrence.currency };
}

function entryMeta(entry: UpcomingEntry): string {
  if (entry.kind === 'plan') {
    const next = nextInstallment(entry.plan);
    return next ? `Cuota ${next.number} de ${entry.plan.installments}` : 'Pago a plazos';
  }
  return `${frequencyLabel(entry.recurrence.frequency)}`;
}

function RailAmount({ minor, currency }: { minor: number; currency: string }) {
  return <p className="font-tabular text-ui-24-bold text-text-primary">{formatMinor(minor, currency)}</p>;
}

function NextPayment({ entry }: { entry: UpcomingEntry }) {
  const amount = entryAmount(entry);
  return (
    <>
      <p className="text-ui-9-strong uppercase tracking-overline text-text-secondary">
        Próximo pago
      </p>
      <div className="flex flex-col gap-1">
        <p className="flex items-center gap-2 text-ui-13-strong text-text-primary">
          <span
            aria-hidden="true"
            className={cn(
              'h-2 w-2 shrink-0 rounded-full',
              entry.overdue ? 'bg-status-danger' : 'bg-accent-default',
            )}
          />
          <span className="min-w-0 truncate">{entry.concept}</span>
        </p>
        <RailAmount minor={amount.minor} currency={amount.currency} />
        <p className="text-ui-10 text-text-secondary">
          {formatLongDate(entry.date)} · {entryMeta(entry)}
        </p>
        <p
          className={cn(
            'text-ui-10-strong',
            entry.overdue ? 'text-status-danger-text' : 'text-accent-strong',
          )}
        >
          {entry.overdue ? 'Vencido' : 'Pendiente'}
        </p>
      </div>
    </>
  );
}

export function UpcomingCalendar({
  plans,
  recurrences,
  today,
}: {
  plans: InstallmentPlan[];
  recurrences: Recurrence[];
  today: string;
}) {
  const currentMonth = today.slice(0, 7);
  const [month, setMonth] = useState(currentMonth);
  const [selected, setSelected] = useState<string | null>(null);

  const monthEntries = useMemo(
    () => buildUpcomingMonthEntries(plans, recurrences, month, today),
    [plans, recurrences, month, today],
  );
  const badges = useMemo(
    () => paymentDayBadges(monthEntries, { hideCurrency: true }),
    [monthEntries],
  );
  const upcoming = useMemo(
    () => buildUpcomingEntries(plans, recurrences, today).entries,
    [plans, recurrences, today],
  );

  const next = upcoming[0] ?? null;
  const after = upcoming.slice(1, 3);
  const dayEntries = selected ? monthEntries.filter((entry) => entry.date === selected) : [];

  const changeMonth = (nextMonth: string) => {
    setMonth(nextMonth < currentMonth ? currentMonth : nextMonth);
    setSelected(null);
  };

  const selectDay = (date: string) => {
    setSelected((current) => (current === date ? null : date));
  };

  return (
    <div className="flex flex-1 flex-col gap-4 px-6 pt-4 md:flex-row md:items-stretch">
      <div className="flex min-w-0 flex-1 flex-col">
        <Calendar
          value={selected ?? undefined}
          onSelect={selectDay}
          month={month}
          onMonthChange={changeMonth}
          minMonth={currentMonth}
          dayBadges={badges}
          showToday={false}
          compact
          fill
        />
      </div>

      <aside className="flex w-full shrink-0 flex-col gap-3 rounded-lg bg-surface-sunken p-3 md:w-sidebar-expanded">
        {selected ? (
          <>
            <p className="text-ui-9-strong uppercase tracking-overline text-text-secondary">
              {formatLongDate(selected)}
            </p>
            {dayEntries.length === 0 ? (
              <p className="text-ui-11 text-text-secondary">Sin pagos este día.</p>
            ) : (
              <div className="flex flex-col gap-3">
                {dayEntries.map((entry) => (
                  <div key={entry.id} className="flex flex-col gap-1">
                    <p className="flex items-center gap-2 text-ui-13-strong text-text-primary">
                      <span
                        aria-hidden="true"
                        className={cn(
                          'h-2 w-2 shrink-0 rounded-full',
                          statusDot[entry.status],
                        )}
                      />
                      <span className="min-w-0 truncate">{entry.concept}</span>
                    </p>
                    <p className="font-tabular text-ui-18-bold text-text-primary">
                      {formatMinor(entry.amountMinor, entry.currency)}
                    </p>
                    <p className={cn('text-ui-10-strong', statusText[entry.status])}>
                      {statusLabel[entry.status]}
                    </p>
                  </div>
                ))}
              </div>
            )}
            {next ? (
              <>
                <div aria-hidden="true" className="h-px bg-border-subtle" />
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  className="text-left text-ui-10-strong text-accent-strong underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                >
                  Ver próximo pago
                </button>
              </>
            ) : null}
          </>
        ) : next ? (
          <>
            <NextPayment entry={next} />
            {after.length > 0 ? (
              <>
                <div aria-hidden="true" className="h-px bg-border-subtle" />
                <div className="flex flex-col gap-1.5">
                  <p className="text-ui-9-strong uppercase tracking-overline text-text-secondary">
                    Después
                  </p>
                  {after.map((entry) => {
                    const amount = entryAmount(entry);
                    return (
                      <div
                        key={entry.key}
                        className="flex items-baseline justify-between gap-2 text-ui-10 text-text-secondary"
                      >
                        <span className="min-w-0 truncate">
                          {formatShortDate(entry.date)} · {entry.concept}
                        </span>
                        <span className="shrink-0 font-tabular text-ui-11-strong text-text-primary">
                          {formatMinor(amount.minor, amount.currency)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </>
            ) : null}
          </>
        ) : (
          <p className="text-ui-11 text-text-secondary">No hay pagos próximos.</p>
        )}
      </aside>
    </div>
  );
}
