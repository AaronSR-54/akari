'use client';

import { useState } from 'react';
import {
  budgetPeriodLabel,
  budgetSummary,
  type BudgetPeriod,
  type CategoryBudget,
} from '@akari/domain';
import {
  BudgetMeter,
  BudgetRow,
  Button,
  Card,
  SectionHeader,
  SegmentedControl,
  SelectPill,
} from '@akari/ui';
import { CategoryBudgetDialog } from './category-budget-dialog';
import { useCategoryBudgets, useCategoryColors } from './hooks';

const periodOrder: BudgetPeriod[] = ['monthly', 'weekly', 'yearly'];
const periodLabels: Record<BudgetPeriod, string> = {
  monthly: 'Mensual',
  weekly: 'Semanal',
  yearly: 'Anual',
};

export function CategoryBudgetsPanel({
  variant = 'full',
  currency,
  className,
}: {
  variant?: 'full' | 'compact';
  currency?: string;
  className?: string;
}) {
  const data = useCategoryBudgets();
  const categoryColors = useCategoryColors();
  const [period, setPeriod] = useState<BudgetPeriod | null>(null);
  const [selectedCurrency, setSelectedCurrency] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [editing, setEditing] = useState<CategoryBudget | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);

  if (!data) return null;

  const currencies = [...new Set(data.budgets.map((budget) => budget.currency))].sort();
  const accountCurrencies = [
    ...new Set([...(currency ? [currency] : []), ...data.accounts.map((account) => account.currency)]),
  ].sort();
  const preferredCurrency =
    selectedCurrency ?? currency ?? data.accounts[0]?.currency ?? currencies[0] ?? 'EUR';
  const activeCurrency = currencies.includes(preferredCurrency)
    ? preferredCurrency
    : (currencies[0] ?? preferredCurrency);

  const statusesForCurrency = data.statuses.filter(
    (status) => status.budget.currency === activeCurrency,
  );
  const periods = periodOrder.filter((value) =>
    statusesForCurrency.some((status) => status.budget.period === value),
  );
  const activePeriod = period && periods.includes(period) ? period : (periods[0] ?? 'monthly');
  const statuses = statusesForCurrency
    .filter((status) => status.budget.period === activePeriod)
    .sort(
      (a, b) =>
        b.percent - a.percent || a.budget.category.localeCompare(b.budget.category, 'es'),
    );
  const summary = budgetSummary(statuses);
  const visible = expanded ? statuses : statuses.slice(0, 4);
  const periodLabel = budgetPeriodLabel(activePeriod);

  const openCreate = () => {
    setEditing(null);
    setDialogOpen(true);
  };
  const openEdit = (budget: CategoryBudget) => {
    setEditing(budget);
    setDialogOpen(true);
  };

  const compactMeter = (
    <BudgetMeter
      limitMinor={summary.limitMinor}
      remainingMinor={summary.remainingMinor}
      percent={summary.percent}
      state={summary.state}
      currency={activeCurrency}
      periodLabel={periodLabel}
      segments={statuses.map((status) => ({
        label: status.budget.category,
        limitMinor: status.budget.amountMinor,
        spentMinor: status.spentMinor,
        percent: status.percent,
        state: status.state,
        color: categoryColors[status.budget.category],
      }))}
    />
  );

  if (variant === 'compact') {
    if (statuses.length === 0) return null;
    return (
      <Card padding="md" className={className} data-panel="budgets-compact">
        {compactMeter}
      </Card>
    );
  }

  return (
    <Card padding="lg" className={className} data-panel="budgets">
      <SectionHeader
        id="limites-gasto"
        title="Límites de gasto"
        action={
          statuses.length > 0 ? (
            <span className="flex items-center gap-3">
              <span className="text-ui-11 text-text-secondary">
                {statuses.length === 1 ? '1 límite' : `${statuses.length} límites`}
              </span>
              <button
                type="button"
                onClick={openCreate}
                className="text-ui-11-strong text-accent-strong underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              >
                Añadir límite
              </button>
            </span>
          ) : undefined
        }
      />

      {statuses.length === 0 ? (
        <div className="flex flex-col items-start gap-3 pt-4">
          <p className="text-ui-12 text-text-secondary">
            Fija un techo por categoría y verás cuánto margen te queda cada periodo.
          </p>
          <Button variant="secondary" size="sm" onClick={openCreate}>
            Añadir límite
          </Button>
        </div>
      ) : (
        <div className="flex flex-col gap-4 pt-4">
          {periods.length > 1 || currencies.length > 1 ? (
            <div className="flex flex-wrap items-center justify-between gap-2">
              {periods.length > 1 ? (
                <SegmentedControl
                  ariaLabel="Periodo de los límites"
                  size="sm"
                  options={periods.map((value) => ({
                    value,
                    label: periodLabels[value],
                  }))}
                  value={activePeriod}
                  onChange={(value) => setPeriod(value)}
                />
              ) : (
                <span />
              )}
              {currencies.length > 1 ? (
                <SelectPill
                  ariaLabel="Divisa de los límites"
                  value={activeCurrency}
                  onChange={(value) => setSelectedCurrency(value)}
                  options={currencies.map((value) => ({ value, label: value }))}
                  className="h-8"
                />
              ) : null}
            </div>
          ) : null}

          {compactMeter}

          <div className="flex flex-col gap-1">
            {visible.map((status) => (
              <BudgetRow
                key={status.budget.id}
                category={status.budget.category}
                categoryColor={categoryColors[status.budget.category]}
                spentMinor={status.spentMinor}
                limitMinor={status.budget.amountMinor}
                remainingMinor={status.remainingMinor}
                percent={status.percent}
                state={status.state}
                currency={status.budget.currency}
                onClick={() => openEdit(status.budget)}
              />
            ))}
          </div>

          {statuses.length > 4 ? (
            <button
              type="button"
              onClick={() => setExpanded((value) => !value)}
              aria-expanded={expanded}
              className="self-start text-ui-11-strong text-accent-strong underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            >
              {expanded ? 'Ver menos' : `Ver los ${statuses.length} límites`}
            </button>
          ) : null}
        </div>
      )}

      <CategoryBudgetDialog
        key={`${editing?.id ?? 'new'}-${String(dialogOpen)}`}
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        budget={editing}
        defaultCurrency={activeCurrency}
        defaultPeriod={activePeriod}
        currencies={accountCurrencies.length > 0 ? accountCurrencies : [activeCurrency]}
      />
    </Card>
  );
}
