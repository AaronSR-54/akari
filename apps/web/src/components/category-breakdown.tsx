'use client';

import { useState } from 'react';
import { Button, Card, CategoryDonut, SectionHeader } from '@akari/ui';
import type { StatsPeriod } from '@akari/domain';
import { CategorySettingsDialog } from './category-settings-dialog';
import { useMovementComposer } from './movement-composer';
import { useCategories, useCategoryTotals } from './hooks';

const periodLabels: Record<StatsPeriod, string> = {
  week: 'Esta semana',
  month: 'Este mes',
  year: 'Este año',
};

export function CategoryBreakdown({
  currency,
  period,
  embedded = false,
  headerless = false,
  className,
}: {
  currency: string;
  period: StatsPeriod;
  /** Sin tarjeta propia para vivir como vista del panel de estadísticas. */
  embedded?: boolean;
  /** La cabecera la pinta el panel; aquí solo queda la acción. */
  headerless?: boolean;
  className?: string;
}) {
  const totals = useCategoryTotals(currency, period);
  const categories = useCategories();
  const openMovement = useMovementComposer();
  const [settingsOpen, setSettingsOpen] = useState(false);
  if (!totals) return null;
  const hasSpend = totals.totalMinor > 0;

  const colors = Object.fromEntries(
    (categories ?? []).map((category) => [category.name, category.color]),
  );

  const configure = (
    <button
      type="button"
      onClick={() => setSettingsOpen(true)}
      aria-haspopup="dialog"
      className="text-ui-11-strong text-accent-strong underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
    >
      Configurar
    </button>
  );

  const body = (
    <>
      {headerless ? null : (
        <SectionHeader
          id={embedded ? 'gasto-categorias-vista' : 'gasto-categorias'}
          title="Gasto por categoría"
          action={configure}
        />
      )}
      {hasSpend ? (
        <div className={headerless ? undefined : 'pt-4'}>
          <CategoryDonut
            items={totals.items}
            totalMinor={totals.totalMinor}
            currency={currency}
            colors={colors}
            periodLabel={periodLabels[period]}
            action={headerless ? configure : undefined}
          />
        </div>
      ) : (
        <div className={`flex flex-col items-start gap-3 ${headerless ? '' : 'pt-4'}`}>
          <p className="text-ui-12 text-text-secondary">
            Aún no hay gastos {periodLabels[period].toLocaleLowerCase('es')}. Cuando registres el
            primero verás aquí su reparto y podrás ajustar tus categorías.
          </p>
          <div className="flex w-full items-center justify-between gap-3">
            <Button variant="secondary" size="sm" onClick={() => openMovement()}>
              Añadir movimiento
            </Button>
            {headerless ? configure : null}
          </div>
        </div>
      )}
      <CategorySettingsDialog open={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </>
  );

  if (embedded) {
    return (
      <div className={className} data-panel="category-breakdown">
        {body}
      </div>
    );
  }

  return (
    <Card padding="lg" className={className} data-panel="category-breakdown">
      {body}
    </Card>
  );
}
