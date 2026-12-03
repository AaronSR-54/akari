'use client';

import type { StatsPeriod } from '@akari/domain';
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
import { ADD_LIMIT_CLASS } from '../lib/stats';
import { CategoryBudgetDialog } from './category-budget-dialog';
import { useCategoryBudgetsPanel } from '../hooks/screens/use-category-budgets-panel';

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
  const {
    loading,
    categoryColors,
    currencies,
    accountCurrencies,
    activeCurrency,
    statuses,
    summary,
    periodLabel,
    defaultPeriod,
    focusedStatus,
    visibleStatuses,
    hiddenCount,
    setSelectedCurrency,
    setFocusedId,
    allOpen,
    setAllOpen,
    editing,
    dialogOpen,
    setDialogOpen,
    openCreate,
    openEdit,
  } = useCategoryBudgetsPanel(period, currency);

  if (loading) return null;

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
                  <button type="button" onClick={openCreate} className={ADD_LIMIT_CLASS}>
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
        defaultPeriod={defaultPeriod}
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
