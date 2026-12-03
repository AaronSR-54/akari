'use client';

import { Card, SegmentedControl, cn } from '@akari/ui';
import { STATS_PERIOD_OPTIONS, STATS_VIEW_COUNT } from '../lib/stats';
import { CarouselDots } from './carousel-dots';
import { CategoryBreakdown } from './category-breakdown';
import { CategoryBudgetsPanel } from './category-budgets-panel';
import { TopExpensesView } from './top-expenses-view';
import { useStatsPanel } from '../hooks/screens/use-stats-panel';

export function StatsPanel({
  currency,
  className,
  onSelectMovement,
}: {
  currency: string;
  className?: string;
  /** Abre el detalle de un movimiento desde el ranking. */
  onSelectMovement?: (id: string) => void;
}) {
  const { period, setPeriod, title, ref, index, goTo, onScroll, onKeyDown } = useStatsPanel();

  return (
    <Card
      padding="none"
      className={cn('py-6 max-sm:py-4', className)}
      data-panel="stats"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 px-6 max-sm:px-4">
        <h2 id="estadisticas" className="text-ui-13-strong text-text-primary">
          {title}
        </h2>
        <SegmentedControl
          ariaLabel="Periodo de las estadísticas"
          options={STATS_PERIOD_OPTIONS}
          value={period}
          onChange={setPeriod}
          size="sm"
        />
      </div>
      <div
        ref={ref}
        role="group"
        aria-label="Estadísticas del periodo"
        tabIndex={0}
        onScroll={onScroll}
        onKeyDown={onKeyDown}
        className="no-scrollbar mt-4 flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring lg:cursor-grab"
        data-stats-carousel
      >
        <section
          aria-label="Gasto por categoría"
          className="w-full shrink-0 snap-start px-6 max-sm:px-4"
          data-stats-view="categories"
        >
          <CategoryBreakdown embedded headerless currency={currency} period={period} />
        </section>
        <section
          aria-label="Límites de gasto"
          className="w-full shrink-0 snap-start px-6 max-sm:px-4"
          data-stats-view="budgets"
        >
          <CategoryBudgetsPanel embedded headerless currency={currency} period={period} />
        </section>
        <section
          aria-label="Mayores gastos"
          className="w-full shrink-0 snap-start px-6 max-sm:px-4"
          data-stats-view="top-expenses"
        >
          <TopExpensesView
            headerless
            currency={currency}
            period={period}
            onSelectMovement={onSelectMovement}
          />
        </section>
      </div>
      <CarouselDots
        count={STATS_VIEW_COUNT}
        index={index}
        onSelect={goTo}
        label="Vistas de estadísticas"
        className="mt-3"
      />
    </Card>
  );
}
