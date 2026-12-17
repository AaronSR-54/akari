'use client';

import { formatMinor, type Group, type GroupExpense } from '@akari/domain';
import { Button, Card, Icon } from '@akari/ui';

function Figure({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5 border-l border-border-subtle px-3 first:border-l-0 first:pl-0 last:pr-0">
      <span className="truncate text-ui-10 text-text-secondary">{label}</span>
      <span className="truncate font-tabular text-ui-16-bold text-text-primary">{value}</span>
    </div>
  );
}

export function GroupActivityCard({
  group,
  expenses,
  onManageMembers,
  onEditIncomes,
  onAddMember,
}: {
  group: Group;
  expenses: GroupExpense[];
  onManageMembers: () => void;
  onEditIncomes: () => void;
  onAddMember: () => void;
}) {
  const count = expenses.length;
  const totalMinor = expenses.reduce((sum, expense) => sum + expense.amountMinor, 0);
  const averageMinor = count > 0 ? Math.round(totalMinor / count) : 0;

  return (
    <Card padding="md" className="flex flex-col gap-3" data-panel="group-activity">
      <div className="grid grid-cols-3">
        <Figure label="Total gastado" value={formatMinor(totalMinor, group.currency)} />
        <Figure label="Gastos" value={String(count)} />
        <Figure
          label="Media por gasto"
          value={count > 0 ? formatMinor(averageMinor, group.currency) : '—'}
        />
      </div>
      <div aria-hidden="true" className="h-px bg-border-subtle" />
      <div className="flex flex-col gap-2">
        <Button variant="secondary" size="sm" onClick={onManageMembers} className="w-full">
          Gestionar miembros
        </Button>
        <Button variant="secondary" size="sm" onClick={onEditIncomes} className="w-full">
          Editar ingresos
        </Button>
        <Button
          variant="secondary"
          size="sm"
          icon={<Icon name="add" size={18} />}
          onClick={onAddMember}
          className="w-full"
        >
          Añadir miembro
        </Button>
      </div>
    </Card>
  );
}
