'use client';

import { formatMinor } from '@akari/domain';
import { categoryColorVar } from './categories.js';
import { cn } from './cn.js';

/** Altura fija de cada fila, compartida con el cálculo de filas que caben. */
export const TOP_EXPENSE_ROW_HEIGHT = 58;

export type TopExpenseListItem = {
  id: string;
  concept: string;
  category: string;
  /** Fecha ya formateada para la línea secundaria. */
  dateLabel: string;
  amountMinor: number;
  /** Peso del gasto sobre el total del periodo, redondeado. */
  percent: number;
};

/**
 * Ranking de los mayores gastos del periodo. La barra de cada fila se mide
 * contra el primer gasto, así que el orden se lee de un vistazo; el porcentaje
 * de la derecha es el peso real sobre el total del periodo.
 */
export function TopExpenseList({
  items,
  colors,
  currency,
  visibleCount,
  onSelect,
  className,
}: {
  items: TopExpenseListItem[];
  /** Color del catálogo por nombre de categoría. */
  colors: Record<string, string>;
  currency: string;
  /** Filas completas que caben en el alto disponible. */
  visibleCount: number;
  /** Si falta, el ranking se pinta como texto, sin filas interactivas. */
  onSelect?: (id: string) => void;
  className?: string;
}) {
  const topAmountMinor = items[0]?.amountMinor ?? 0;
  const visible = items.slice(0, Math.max(1, Math.min(visibleCount, items.length)));
  const rowClass =
    'group flex h-full w-full flex-col justify-center gap-1 rounded-lg px-2 text-left transition-colors duration-fast hover:bg-surface-sunken focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring';

  return (
    <ol
      aria-label="Mayores gastos del periodo"
      className={cn('flex flex-col justify-between overflow-hidden', className)}
    >
      {visible.map((item, index) => {
        const color = colors[item.category];
        const token = categoryColorVar(color) ?? '--color-accent-default';
        const width =
          topAmountMinor > 0
            ? Math.max(2, Math.round((item.amountMinor / topAmountMinor) * 100))
            : 100;

        const body = (
          <>
            <span className="grid grid-cols-[1rem_minmax(0,1fr)_auto] items-start gap-x-2 gap-y-0.5">
              <span
                className={cn(
                  'row-span-2 pt-0.5 font-tabular text-ui-11',
                  index === 0 ? 'text-accent-strong' : 'text-text-tertiary',
                )}
              >
                {index + 1}
              </span>
              <span
                className={cn(
                  'min-w-0 truncate text-text-primary',
                  index === 0 ? 'text-ui-20-bold' : 'text-ui-12-strong',
                )}
              >
                {item.concept}
              </span>
              <span
                className={cn(
                  'text-right font-tabular',
                  index === 0
                    ? 'text-ui-20-bold text-text-primary'
                    : 'text-ui-13-strong text-text-primary',
                )}
              >
                {formatMinor(item.amountMinor, currency)}
              </span>
              <span className="min-w-0 truncate text-ui-10 text-text-secondary">
                {item.category} · {item.dateLabel}
              </span>
              <span className="text-right font-tabular text-ui-10 text-text-secondary">
                <span data-top-expense-percent className="italic">
                  {item.percent} %
                </span>
              </span>
            </span>
            <span className="ml-6 block h-hairline overflow-hidden rounded-full bg-surface-sunken">
              <span
                data-top-expense-bar
                className="block h-full rounded-full"
                style={{ width: `${width}%`, backgroundColor: `var(${token})` }}
              />
            </span>
          </>
        );

        return (
          <li
            key={item.id}
            data-top-expense-item
            className="h-row-relaxed shrink-0"
          >
            {onSelect ? (
              <button
                type="button"
                onClick={() => onSelect(item.id)}
                aria-label={`Puesto ${index + 1}: ${item.concept}, ${formatMinor(item.amountMinor, currency)}, ${item.percent} % del gasto, ${item.category}, ${item.dateLabel}`}
                className={rowClass}
              >
                {body}
              </button>
            ) : (
              <div className={rowClass}>{body}</div>
            )}
          </li>
        );
      })}
    </ol>
  );
}
