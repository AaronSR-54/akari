'use client';

import type { ReactNode } from 'react';
import { formatMinor, type GroupExpense } from '@akari/domain';
import { Card, Icon, StatePage } from '@akari/ui';
import { formatLongDate } from '../lib/format';

export function GroupExpenseList({
  expenses,
  memberNames,
  onOpen,
  limit,
  emptyAction,
}: {
  expenses: GroupExpense[];
  memberNames: Record<string, string>;
  onOpen: (expenseId: string) => void;
  limit?: number;
  emptyAction?: ReactNode;
}) {
  if (expenses.length === 0) {
    return (
      <Card padding="lg">
        <StatePage
          type="empty"
          title="Todavía no hay gastos"
          description="Registra el primero con «Registrar gasto» para empezar a repartir."
          className="border-0 bg-transparent py-4"
          primaryAction={emptyAction}
        />
      </Card>
    );
  }

  const visible = limit ? expenses.slice(0, limit) : expenses;

  return (
    <Card padding="none" className="overflow-hidden">
      <div className="flex flex-col divide-y divide-border-subtle">
        {visible.map((expense) => (
          <button
            key={expense.id}
            type="button"
            aria-label={`Ver detalle de ${expense.concept}`}
            onClick={() => onOpen(expense.id)}
            className="flex w-full items-center gap-3 px-4 py-3.5 text-left transition-colors duration-fast hover:bg-surface-sunken focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-focus-ring"
          >
            <span
              aria-hidden="true"
              className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-surface-sunken text-text-secondary"
            >
              <Icon name="users" size={18} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-ui-14-strong text-text-primary">{expense.concept}</p>
              <p className="truncate text-ui-11 text-text-secondary">
                Pagó {memberNames[expense.payerMemberId]} · {expense.shares.length}{' '}
                {expense.shares.length === 1 ? 'participante' : 'participantes'}
              </p>
              {expense.originalCurrency ? (
                <p className="text-ui-10 text-text-secondary">
                  Original:{' '}
                  {formatMinor(expense.originalAmountMinor ?? 0, expense.originalCurrency)} · tipo{' '}
                  {expense.exchangeRate}
                </p>
              ) : null}
            </div>
            <div className="flex shrink-0 flex-col items-end gap-0.5">
              <span className="font-tabular text-ui-14-strong text-text-primary">
                {formatMinor(expense.amountMinor, expense.currency)}
              </span>
              <span className="text-ui-10 text-text-secondary">{formatLongDate(expense.date)}</span>
            </div>
          </button>
        ))}
      </div>
    </Card>
  );
}
