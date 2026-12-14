'use client';

import Link from 'next/link';
import { useState } from 'react';
import { formatMinor, type Account, type Movement } from '@akari/domain';
import { Card, IconArrows, MovementRow, SectionHeader, cn } from '@akari/ui';
import { ActionButton } from './action-link';
import { BankIcon } from './bank-icon';
import { CarouselDots } from './carousel-dots';
import { formatShortDate } from '../lib/format';
import { useCarousel } from '../hooks/layout/use-carousel';
import {
  BALANCE_MOVEMENT_LIMIT,
  BALANCE_WIDGET_SLIDES,
  balanceToneClass,
} from '../lib/stats';

type BalanceView = 'total' | 'change' | 'daily' | 'percent';

const BALANCE_VIEWS: BalanceView[] = ['total', 'change', 'daily', 'percent'];

const signedPercent = (value: number) =>
  new Intl.NumberFormat('es-ES', {
    style: 'percent',
    maximumFractionDigits: 1,
    signDisplay: 'always',
  })
    .format(value)
    .replace('-', '−');

export function BalanceMovementsWidget({
  currency,
  estimatedTotalMinor,
  currentTotalMinor,
  remainingDays = 0,
  incomeMinor,
  expenseMinor,
  netMinor,
  movements,
  bankIdFor,
  onSelectMovement,
  onAddMovement,
  className,
}: {
  currency: string;
  estimatedTotalMinor?: number;
  currentTotalMinor?: number;
  remainingDays?: number;
  /** Ingresos acumulados del mes, en la unidad menor. */
  incomeMinor?: number;
  /** Gastos acumulados del mes, en la unidad menor. */
  expenseMinor?: number;
  /** Neto acumulado del mes, en la unidad menor. */
  netMinor?: number;
  movements: Movement[];
  bankIdFor: (accountId: string) => Account['bankId'];
  onSelectMovement: (id: string) => void;
  onAddMovement: () => void;
  className?: string;
}) {
  const { ref, index, goTo, onScroll, onKeyDown } = useCarousel(BALANCE_WIDGET_SLIDES.length);
  const shown = movements.slice(0, BALANCE_MOVEMENT_LIMIT);
  const hasEstimate = estimatedTotalMinor != null;
  const currentTotal = currentTotalMinor ?? 0;
  const projectedTotal = estimatedTotalMinor ?? currentTotal;
  const change = projectedTotal - currentTotal;
  const dailyChange = Math.round(change / Math.max(remainingDays, 1));
  const percentChange = currentTotal !== 0 ? change / currentTotal : null;
  const [view, setView] = useState<BalanceView>('total');
  const views = BALANCE_VIEWS.filter((candidate) => {
    if (!hasEstimate) return candidate === 'total';
    if (candidate === 'percent') return percentChange != null;
    return true;
  });
  const changeView = () => {
    const current = Math.max(views.indexOf(view), 0);
    setView(views[(current + 1) % views.length]!);
  };
  const metric = (() => {
    switch (view) {
      case 'change':
        return {
          label: 'Cambio previsto',
          value: formatMinor(change, currency, { signed: true }),
          tone: balanceToneClass(change),
        };
      case 'daily':
        return {
          label: 'Media diaria',
          value: formatMinor(dailyChange, currency, { signed: true }),
          tone: balanceToneClass(dailyChange),
        };
      case 'percent':
        return {
          label: 'Variación prevista',
          value: percentChange == null ? '—' : signedPercent(percentChange),
          tone: balanceToneClass(change),
        };
      default:
        return {
          label: 'Saldo estimado',
          value: hasEstimate ? formatMinor(projectedTotal, currency) : '—',
          tone: 'text-text-primary',
        };
    }
  })();

  const monthTotals =
    incomeMinor == null || expenseMinor == null || netMinor == null
      ? null
      : [
          { id: 'income', label: 'Ingresos del mes', minor: incomeMinor },
          { id: 'expense', label: 'Gastos del mes', minor: -expenseMinor },
          { id: 'net', label: 'Neto del mes', minor: netMinor },
        ];

  return (
    <Card
      padding="none"
      data-panel="balance-movements"
      className={cn('flex flex-col gap-2 py-5', className)}
    >
      <div
        ref={ref}
        role="group"
        aria-label="Últimos movimientos y balance"
        tabIndex={0}
        onScroll={onScroll}
        onKeyDown={onKeyDown}
        className="no-scrollbar flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring lg:cursor-grab"
      >
        <div className="flex w-full shrink-0 snap-start flex-col">
          <div className="px-5 pb-1">
            <SectionHeader
              id="ultimos-movimientos"
              title="Últimos movimientos"
              action={
                movements.length === 0 ? undefined : (
                  <Link
                    href="/movimientos"
                    className="text-ui-11-strong text-accent-strong underline-offset-4 hover:underline"
                  >
                    Ver todos
                  </Link>
                )
              }
            />
          </div>
          {movements.length === 0 ? (
            <div className="flex flex-col items-start justify-center gap-2 px-5">
              <p className="text-ui-11 text-text-secondary">
                Todavía no hay movimientos. Registra el primero para verlo aquí.
              </p>
              <ActionButton
                variant="secondary"
                className="h-9 px-4 text-ui-11-strong"
                onClick={onAddMovement}
              >
                Añadir movimiento
              </ActionButton>
            </div>
          ) : (
            <>
              {shown.map((movement) => (
                <MovementRow
                  key={movement.id}
                  concept={movement.concept}
                  category={movement.category}
                  dateLabel={formatShortDate(movement.date)}
                  amountMinor={movement.amountMinor}
                  currency={movement.currency}
                  type={movement.type}
                  dense
                  icon={<BankIcon bankId={bankIdFor(movement.accountId)} size={32} />}
                  iconTone="plain"
                  onClick={() => onSelectMovement(movement.id)}
                />
              ))}
            </>
          )}
        </div>
        <div className="flex w-full shrink-0 snap-start flex-col px-5">
          <SectionHeader
            id="balance-movimientos"
            title="Balance del mes"
            action={
              <button
                type="button"
                onClick={changeView}
                aria-label={`Cambiar la vista del balance. Vista actual: ${metric.label}.`}
                className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-ui-10 text-text-secondary transition-colors duration-fast hover:bg-surface-sunken hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              >
                <IconArrows size={16} />
                <span>Cambiar</span>
              </button>
            }
          />
          <div className="flex flex-1 flex-col justify-center gap-1">
            <p className="text-ui-10 uppercase tracking-overline text-text-secondary">
              {metric.label}
            </p>
            <p className="font-tabular text-ui-28-bold text-text-primary">
              <span className={metric.tone}>{metric.value}</span>
            </p>
            {hasEstimate ? (
              <p className="text-ui-10 text-text-secondary">
                Ahora:{' '}
                <span className="font-tabular text-text-primary">
                  {formatMinor(currentTotal, currency)}
                </span>
                {view === 'total' ? null : (
                  <>
                    {' '}
                    · Estimado:{' '}
                    <span className="font-tabular text-text-primary">
                      {formatMinor(projectedTotal, currency)}
                    </span>
                  </>
                )}
              </p>
            ) : (
              <p className="text-ui-10 text-text-secondary">
                Sin datos suficientes para estimar el cierre del mes.
              </p>
            )}
            {view === 'daily' ? (
              <p className="text-ui-10 text-text-secondary">
                {remainingDays > 0 ? `Quedan ${remainingDays} días de mes` : 'Último día del mes'}
              </p>
            ) : null}
          </div>
          {monthTotals ? (
            <dl className="mt-2.5 flex flex-col gap-1 rounded-lg bg-surface-sunken px-3 py-2.5">
              {monthTotals.map((row) => (
                <div key={row.id} className="flex items-baseline justify-between gap-4">
                  <dt className="text-ui-10 text-text-secondary">{row.label}</dt>
                  <dd
                    className={cn(
                      'font-tabular text-ui-11-strong',
                      balanceToneClass(row.minor),
                    )}
                  >
                    {formatMinor(row.minor, currency, { signed: true })}
                  </dd>
                </div>
              ))}
            </dl>
          ) : null}
        </div>
      </div>
      <CarouselDots
        count={BALANCE_WIDGET_SLIDES.length}
        index={index}
        onSelect={goTo}
        label="Vistas del balance"
      />
    </Card>
  );
}
