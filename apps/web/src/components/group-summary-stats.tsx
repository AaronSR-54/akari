'use client';

import { formatMinor, type GroupExpense } from '@akari/domain';

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5 rounded-lg bg-surface-default px-3 py-2.5">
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
    <div className="grid grid-cols-3 gap-2.5 rounded-xl bg-surface-sunken p-2.5">
      <Stat label="Total gastado" value={formatMinor(totalMinor, currency)} />
      <Stat label="Gastos" value={String(expenses.length)} />
      <Stat label="Personas" value={String(memberCount)} />
    </div>
  );
}
