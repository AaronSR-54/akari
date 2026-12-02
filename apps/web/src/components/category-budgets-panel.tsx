'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  budgetSummary,
  type BudgetPeriod,
  type CategoryBudget,
  type StatsPeriod,
} from '@akari/domain';
import {
  BudgetFocusCard,
  BudgetMeter,
  BudgetRow,
  BudgetStateChips,
  BudgetSummary,
  Button,
  Card,
  Modal,
  SectionHeader,
  SelectPill,
  cn,
} from '@akari/ui';
import { CategoryBudgetDialog } from './category-budget-dialog';
import { useCategoryBudgets, useCategoryColors } from './hooks';

const statsBudgetPeriod: Record<StatsPeriod, BudgetPeriod> = {
  week: 'weekly',
  month: 'monthly',
  year: 'yearly',
};

const statsPeriodLabel: Record<StatsPeriod, string> = {
  week: 'Esta semana',
  month: 'Este mes',
  year: 'Este año',
};

/** Chips visibles antes de resumir el resto en «+N». */
const VISIBLE_CHIPS = 5;

const addLimitClass =
  'text-ui-11-strong text-accent-strong underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring';

export function CategoryBudgetsPanel({
  variant = 'full',
  currency,
  period,
  embedded = false,
  headerless = false,
  className,
}: {
  variant?: 'full' | 'compact';
  currency?: string;
  /** Periodo global del panel de estadísticas; el panel no tiene selector propio. */
  period: StatsPeriod;
  /** Sin tarjeta propia para vivir como vista del panel de estadísticas. */
  embedded?: boolean;
  /** La cabecera la pinta el panel; aquí solo queda el contenido. */
  headerless?: boolean;
  className?: string;
}) {
  const data = useCategoryBudgets(period);
  const categoryColors = useCategoryColors();
  const [selectedCurrency, setSelectedCurrency] = useState<string | null>(null);
  const [focusedId, setFocusedId] = useState<string | null>(null);
  const [allOpen, setAllOpen] = useState(false);
  const [editing, setEditing] = useState<CategoryBudget | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const knownIds = useRef<Set<string>>(new Set());

  const currencies = data ? [...new Set(data.budgets.map((budget) => budget.currency))].sort() : [];
  const accountCurrencies = data
    ? [
        ...new Set([
          ...(currency ? [currency] : []),
          ...data.accounts.map((account) => account.currency),
        ]),
      ].sort()
    : [];
  const preferredCurrency =
    selectedCurrency ?? currency ?? data?.accounts[0]?.currency ?? currencies[0] ?? 'EUR';
  const activeCurrency = currencies.includes(preferredCurrency)
    ? preferredCurrency
    : (currencies[0] ?? preferredCurrency);

  const statuses = useMemo(
    () =>
      data
        ? data.statuses
            .filter((status) => status.budget.currency === activeCurrency)
            .sort(
              (a, b) =>
                b.percent - a.percent ||
                a.budget.category.localeCompare(b.budget.category, 'es'),
            )
        : [],
    [data, activeCurrency],
  );

  // Mantiene el foco en la peor categoría al abrir, en la recién creada al
  // añadir un límite y en la peor restante al borrar la enfocada.
  useEffect(() => {
    const ids = new Set(statuses.map((status) => status.budget.id));
    if (statuses.length === 0) {
      knownIds.current = ids;
      setFocusedId((current) => (current === null ? current : null));
      return;
    }
    const added = statuses.find((status) => !knownIds.current.has(status.budget.id));
    const valid = focusedId !== null && ids.has(focusedId);
    knownIds.current = ids;
    if (added) setFocusedId(added.budget.id);
    else if (!valid) setFocusedId(statuses[0]!.budget.id);
  }, [statuses, focusedId]);

  if (!data) return null;

  const summary = budgetSummary(statuses);
  const periodLabel = statsPeriodLabel[period];
  const focusedStatus =
    (focusedId ? statuses.find((status) => status.budget.id === focusedId) : undefined) ??
    statuses[0];
  const visibleStatuses = focusedStatus
    ? statuses.filter(
        (status, index) =>
          index < VISIBLE_CHIPS || status.budget.id === focusedStatus.budget.id,
      )
    : [];
  const hiddenCount = statuses.length - visibleStatuses.length;

  const openCreate = () => {
    setEditing(null);
    setDialogOpen(true);
  };
  const openEdit = (budget: CategoryBudget) => {
    setEditing(budget);
    setDialogOpen(true);
  };

  if (variant === 'compact') {
    if (statuses.length === 0) return null;
    return (
      <Card padding="md" className={className} data-panel="budgets-compact">
        <BudgetMeter
          limitMinor={summary.limitMinor}
          remainingMinor={summary.remainingMinor}
          percent={summary.percent}
          state={summary.state}
          currency={activeCurrency}
          periodLabel={periodLabel}
          segments={statuses.map((status) => ({
            label: status.budget.category,
            limitMinor: status.limitMinor,
            spentMinor: status.spentMinor,
            percent: status.percent,
            state: status.state,
            color: categoryColors[status.budget.category],
          }))}
        />
      </Card>
    );
  }

  const body = (
    <>
      {headerless ? null : (
        <SectionHeader
          id={embedded ? 'limites-gasto-vista' : 'limites-gasto'}
          title="Límites de gasto"
        />
      )}

      {statuses.length === 0 || !focusedStatus ? (
        <div
          className={
            headerless ? 'flex flex-col items-start gap-3' : 'flex flex-col items-start gap-3 pt-4'
          }
        >
          <p className="text-ui-12 text-text-secondary">
            Fija un techo por categoría y verás cuánto margen te queda cada periodo.
          </p>
          <Button variant="secondary" size="sm" onClick={openCreate}>
            Añadir límite
          </Button>
        </div>
      ) : (
        <div
          className={cn(
            'flex flex-1 flex-col gap-2.5',
            headerless ? undefined : 'pt-4',
          )}
        >
          <div data-budget-summary>
            <BudgetSummary
              limitMinor={summary.limitMinor}
              remainingMinor={summary.remainingMinor}
              percent={summary.percent}
              currency={activeCurrency}
              action={
                <div className="flex items-center gap-2">
                  {currencies.length > 1 ? (
                    <SelectPill
                      ariaLabel="Divisa de los límites"
                      value={activeCurrency}
                      onChange={(value) => setSelectedCurrency(value)}
                      options={currencies.map((value) => ({ value, label: value }))}
                      className="h-7"
                    />
                  ) : null}
                  <button type="button" onClick={openCreate} className={addLimitClass}>
                    Añadir límite
                  </button>
                </div>
              }
            />
          </div>

          <BudgetFocusCard
            category={focusedStatus.budget.category}
            color={categoryColors[focusedStatus.budget.category]}
            spentMinor={focusedStatus.spentMinor}
            limitMinor={focusedStatus.limitMinor}
            remainingMinor={focusedStatus.remainingMinor}
            percent={focusedStatus.percent}
            state={focusedStatus.state}
            currency={focusedStatus.budget.currency}
            onEdit={() => openEdit(focusedStatus.budget)}
            className="flex-1"
          />

          {statuses.length > 1 ? (
            <BudgetStateChips
              items={visibleStatuses.map((status) => ({
                id: status.budget.id,
                category: status.budget.category,
                color: categoryColors[status.budget.category],
                percent: status.percent,
                state: status.state,
              }))}
              focusedId={focusedStatus.budget.id}
              onFocus={setFocusedId}
              hiddenCount={hiddenCount}
              onShowAll={() => setAllOpen(true)}
            />
          ) : null}
        </div>
      )}

      <Modal
        open={allOpen}
        onClose={() => setAllOpen(false)}
        title="Todos los límites"
        placement="bottom"
      >
        <p className="pb-2 text-ui-10 text-text-secondary">
          Ordenados de peor a mejor. Toca uno para editarlo.
        </p>
        <div className="flex flex-col gap-1">
          {statuses.map((status) => (
            <BudgetRow
              key={status.budget.id}
              category={status.budget.category}
              categoryColor={categoryColors[status.budget.category]}
              spentMinor={status.spentMinor}
              limitMinor={status.limitMinor}
              remainingMinor={status.remainingMinor}
              percent={status.percent}
              state={status.state}
              currency={status.budget.currency}
              onClick={() => {
                setAllOpen(false);
                openEdit(status.budget);
              }}
            />
          ))}
        </div>
      </Modal>

      <CategoryBudgetDialog
        key={`${editing?.id ?? 'new'}-${String(dialogOpen)}`}
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        budget={editing}
        defaultCurrency={activeCurrency}
        defaultPeriod={statsBudgetPeriod[period]}
        currencies={accountCurrencies.length > 0 ? accountCurrencies : [activeCurrency]}
      />
    </>
  );

  if (embedded) {
    return (
      <div className={cn('flex h-full flex-col', className)} data-panel="budgets">
        {body}
      </div>
    );
  }

  return (
    <Card padding="lg" className={className} data-panel="budgets">
      {body}
    </Card>
  );
}
