'use client';

import Link from 'next/link';
import { memo } from 'react';
import { formatMinor, frequencyLabel } from '@akari/domain';
import {
  Amount,
  Badge,
  Card,
  CategoryDot,
  DateTile,
  IconChevronLeft,
  IconIncome,
  IconRepeat,
  ProgressInline,
} from '@akari/ui';
import { formatLongDate } from '../lib/format';
import type { PaymentEntry, PaymentMonthGroup } from '../lib/payments';
import { useNearViewport } from '../hooks/layout/use-near-viewport';
import { BankIcon } from './bank-icon';

type ListProps = {
  today: string;
  categoryColors?: Record<string, string>;
};

export const PaymentRow = memo(function PaymentRow({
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
  const isToday = entry.date === today;
  return (
    <Link
      href={href}
      data-payment-date={entry.date}
      data-recurrence={entry.kind === 'recurrence' ? entry.id : undefined}
      data-installment-plan={entry.kind === 'installment' ? entry.id : undefined}
      aria-label={`Ver detalle de ${entry.concept} · ${formatLongDate(entry.date)}`}
      className="group flex items-center gap-3 px-4 py-3.5 transition-colors duration-fast hover:bg-surface-sunken focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-focus-ring"
    >
      <DateTile date={entry.date} />

      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5">
          <span className="truncate text-ui-14-strong text-text-primary">{entry.concept}</span>
          {isToday && status !== 'completed' && status !== 'finished' ? (
            <Badge tone="neutral">Hoy</Badge>
          ) : null}
          {status === 'overdue' ? <Badge tone="negative">Vencido</Badge> : null}
          {status === 'paused' ? <Badge tone="neutral">Pausada</Badge> : null}
          {status === 'completed' ? <Badge tone="positive">Completado</Badge> : null}
          {status === 'finished' ? <Badge tone="neutral">Finalizado</Badge> : null}
        </div>
        <p className="flex h-6 min-w-0 items-center gap-1.5 text-ui-11 text-text-secondary">
          {entry.kind === 'installment' &&
          entry.installmentNumber &&
          entry.installmentTotal ? (
            <ProgressInline
              paid={entry.installmentNumber}
              total={entry.installmentTotal}
              percent={Math.round((entry.installmentNumber / entry.installmentTotal) * 100)}
              status={
                status === 'overdue'
                  ? 'overdue'
                  : status === 'completed'
                    ? 'completed'
                    : status === 'finished' || status === 'paused'
                      ? 'finished'
                      : 'on-track'
              }
              label={entry.concept}
              variant="pill"
              value={
                <span>
                  {entry.installmentNumber} de {entry.installmentTotal}
                </span>
              }
            />
          ) : entry.income ? (
            <span className="inline-flex h-6 shrink-0 items-center gap-1 rounded-full bg-status-positive-soft px-2 text-ui-10-strong text-status-positive-text">
              <IconIncome size={16} />
              Ingreso
            </span>
          ) : entry.frequency ? (
            <span className="inline-flex h-6 shrink-0 items-center gap-1.5 rounded-full bg-surface-sunken px-2 text-ui-10-strong text-text-secondary transition-colors duration-fast group-hover:bg-surface-raised">
              <IconRepeat size={16} />
              {frequencyLabel(entry.frequency)}
            </span>
          ) : null}
          {entry.category ? (
            <span className="hidden shrink-0 items-center gap-1 sm:inline-flex">
              {categoryColor ? <CategoryDot color={categoryColor} /> : null}
              {entry.category}
            </span>
          ) : null}
        </p>
      </div>

      <div className="flex shrink-0 flex-col items-end gap-0.5">
        <Amount
          minor={entry.amountMinor}
          currency={entry.currency}
          type={entry.income ? 'income' : undefined}
          signed={entry.income}
          className="text-ui-16-bold"
        />
        <span className="flex max-w-28 items-center gap-1 text-ui-10 text-text-tertiary">
          <BankIcon bankId={entry.accountBankId} size={16} />
          <span className="min-w-0 truncate">{entry.accountName}</span>
        </span>
      </div>

      <IconChevronLeft
        size={16}
        className="shrink-0 rotate-180 text-text-tertiary transition-transform duration-fast group-hover:translate-x-0.5"
        aria-hidden="true"
      />
    </Link>
  );
});

function Rows({ entries, today, categoryColors }: { entries: PaymentEntry[] } & ListProps) {
  return (
    <Card padding="none" className="overflow-hidden">
      <div className="flex flex-col divide-y divide-border-subtle">
        {entries.map((entry) => (
          <PaymentRow
            key={`${entry.kind}-${entry.occurrence}`}
            entry={entry}
            today={today}
            categoryColor={categoryColors?.[entry.category]}
          />
        ))}
      </div>
    </Card>
  );
}

export const PaymentMonthSection = memo(function PaymentMonthSection({
  group,
  today,
  categoryColors,
  priority = false,
}: { group: PaymentMonthGroup; priority?: boolean } & ListProps) {
  // Los primeros meses se pintan siempre; el resto se monta al acercarse.
  const { ref, visible } = useNearViewport<HTMLElement>({ enabled: !priority });
  const placeholderHeight = group.entries.length * 81 + 32;

  return (
    <section
      ref={ref}
      aria-label={group.label}
      data-payment-month={group.key}
      className="flex flex-col gap-1.5"
    >
      <div className="flex items-baseline justify-between gap-3 px-4">
        <h2 className="text-ui-12-strong text-text-primary">{group.label}</h2>
        <span className="flex items-baseline gap-2 text-ui-10 text-text-secondary">
          <span>{group.entries.length === 1 ? '1 pago' : `${group.entries.length} pagos`}</span>
          {group.totals.length > 0 ? <span aria-hidden="true">·</span> : null}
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
      {visible ? (
        <Rows entries={group.entries} today={today} categoryColors={categoryColors} />
      ) : (
        <div style={{ height: `${placeholderHeight}px` }} aria-hidden="true" />
      )}
    </section>
  );
});

export const PaymentStatusSection = memo(function PaymentStatusSection({
  title,
  entries,
  today,
  categoryColors,
}: { title: string; entries: PaymentEntry[] } & ListProps) {
  return (
    <section aria-label={title} className="flex flex-col gap-1.5">
      <h2 className="px-4 text-ui-12-strong text-text-primary">{title}</h2>
      <Rows entries={entries} today={today} categoryColors={categoryColors} />
    </section>
  );
});
