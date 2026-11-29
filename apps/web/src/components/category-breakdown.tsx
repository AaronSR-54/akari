'use client';

import { useState } from 'react';
import { Card, CategoryDonut, SectionHeader } from '@akari/ui';
import { CategorySettingsDialog } from './category-settings-dialog';
import { useCategories, useCategoryTotals } from './hooks';

export function CategoryBreakdown({
  currency,
  className,
}: {
  currency: string;
  className?: string;
}) {
  const totals = useCategoryTotals(currency);
  const categories = useCategories();
  const [settingsOpen, setSettingsOpen] = useState(false);
  if (!totals) return null;
  const hasSpend = totals.totalMinor > 0;

  const colors = Object.fromEntries(
    (categories ?? []).map((category) => [category.name, category.color]),
  );

  return (
    <Card padding="lg" className={className} data-panel="category-breakdown">
      <SectionHeader
        id="gasto-categorias"
        title="Gasto por categoría"
        action={
          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            aria-haspopup="dialog"
            className="text-ui-11-strong text-accent-strong underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            Configurar
          </button>
        }
      />
      {hasSpend ? (
        <div className="pt-4">
          <CategoryDonut
            items={totals.items}
            totalMinor={totals.totalMinor}
            currency={currency}
            colors={colors}
          />
        </div>
      ) : (
        <p className="pt-4 text-ui-12 text-text-secondary">
          Aún no hay gastos este mes. Cuando registres el primero verás aquí su reparto y podrás
          ajustar tus categorías.
        </p>
      )}
      <CategorySettingsDialog open={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </Card>
  );
}
