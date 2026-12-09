'use client';

import { formatMinor, type GroupExpense } from '@akari/domain';
import { Card } from '@akari/ui';

function StatRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3 py-3">
      <span className="text-ui-11 text-text-secondary">{label}</span>
      <span className="font-tabular text-ui-14-bold text-text-primary">{value}</span>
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
    <Card padding="none" className="px-5">
      <div className="flex flex-col divide-y divide-border-subtle">
        <StatRow label="Total gastado" value={formatMinor(totalMinor, currency)} />
        <StatRow label="Gastos" value={String(expenses.length)} />
        <StatRow label="Personas" value={String(memberCount)} />
      </div>
    </Card>
  );
}
