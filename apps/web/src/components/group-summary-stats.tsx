'use client';

import { formatMinor, type GroupExpense } from '@akari/domain';
import { Card } from '@akari/ui';

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5 px-3 first:pl-0 last:pr-0">
      <span className="truncate text-ui-10 text-text-secondary">{label}</span>
      <span className="truncate font-tabular text-ui-16-bold text-text-primary">{value}</span>
    </div>
  );
}

export function GroupSummaryStats({
  expenses,
  memberCount,
  currency,
}: {
  expenses: GroupExpense[];
  memberCount: number;
  currency: string;
}) {
  const totalMinor = expenses.reduce((sum, expense) => sum + expense.amountMinor, 0);

  return (
    <Card padding="md">
      <div className="grid grid-cols-3 divide-x divide-border-subtle">
        <Stat label="Total gastado" value={formatMinor(totalMinor, currency)} />
        <Stat label="Gastos" value={String(expenses.length)} />
        <Stat label="Personas" value={String(memberCount)} />
      </div>
    </Card>
  );
}
