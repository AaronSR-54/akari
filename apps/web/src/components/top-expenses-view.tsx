'use client';

import { useRef } from 'react';
import type { StatsPeriod } from '@akari/domain';
import {
  Button,
  SectionHeader,
  TOP_EXPENSE_ROW_HEIGHT,
  TopExpenseList,
  cn,
} from '@akari/ui';
import { useCategoryColors, useTopExpenses } from './hooks';
import { formatShortDate } from '../lib/format';
import { useFitCount } from '../lib/use-fit-count';
import { useMovementComposer } from './movement-composer';

export function TopExpensesView({
  currency,
  period,
  headerless = false,
  onSelectMovement,
}: {
  currency: string;
  period: StatsPeriod;
  /** La cabecera la pinta el panel de estadísticas. */
  headerless?: boolean;
  /** Abre el detalle del movimiento al pulsar una fila. */
  onSelectMovement?: (id: string) => void;
}) {
  const data = useTopExpenses(currency, period);
  const colors = useCategoryColors();
  const openMovement = useMovementComposer();
  const listRef = useRef<HTMLDivElement>(null);
  const fitted = useFitCount(
    listRef,
    TOP_EXPENSE_ROW_HEIGHT,
    1,
    data?.items.length ?? 0,
  );

  if (!data) return null;

  if (!data.hasData) {
    return (
      <div className="flex h-full flex-col" data-panel="top-expenses">
        {headerless ? null : <SectionHeader id="mayores-gastos-vista" title="Mayores gastos" />}
        <div className={cn('flex flex-col items-start gap-3', !headerless && 'pt-4')}>
          <p className="text-ui-12 text-text-secondary">
            Aún no hay gastos en este periodo. Registra el primero para ver aquí el ranking.
          </p>
          <Button variant="secondary" size="sm" onClick={() => openMovement()}>
            Añadir movimiento
          </Button>
        </div>
      </div>
    );
  }

  const items = data.items.map((item) => ({
    id: item.id,
    concept: item.concept,
    category: item.category,
    dateLabel: formatShortDate(item.date),
    amountMinor: item.amountMinor,
    percent: item.percent,
  }));
  const shown = Math.min(items.length, Math.max(3, fitted));

  return (
    <div className="flex h-full min-h-0 flex-col" data-panel="top-expenses">
      {headerless ? null : <SectionHeader id="mayores-gastos-vista" title="Mayores gastos" />}
      <div
        ref={listRef}
        data-top-expenses-list
        className={cn(
          'relative flex-1',
          items.length >= 3 ? 'min-h-top-expense-min' : 'min-h-0',
        )}
      >
        <TopExpenseList
          items={items}
          colors={colors ?? {}}
          currency={currency}
          visibleCount={shown}
          onSelect={onSelectMovement}
          className="absolute inset-0"
        />
      </div>
    </div>
  );
}
