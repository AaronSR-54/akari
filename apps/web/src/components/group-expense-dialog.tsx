'use client';

import { useState } from 'react';
import type { Account, Group, GroupExpense } from '@akari/domain';
import { Button, Modal } from '@akari/ui';
import { GroupExpenseForm } from './forms/group-expense-form';

const FORM_ID = 'group-expense-dialog-form';

export function GroupExpenseDialog({
  group,
  accounts,
  balances,
  memberIncomes,
  expense,
  open,
  onClose,
}: {
  group: Group;
  accounts: Account[];
  balances?: Record<string, { minor: number } | undefined>;
  memberIncomes?: Record<string, number>;
  expense: GroupExpense | null;
  open: boolean;
  onClose: () => void;
}) {
  const [saving, setSaving] = useState(false);

  const close = () => {
    setSaving(false);
    onClose();
  };

  return (
    <Modal
      open={open && Boolean(expense)}
      onClose={close}
      title="Editar gasto"
      width="wide"
      footer={
        <>
          <Button variant="secondary" onClick={close} disabled={saving}>
            Cancelar
          </Button>
          <Button type="submit" form={FORM_ID} loading={saving}>
            Guardar cambios
          </Button>
        </>
      }
    >
      {expense ? (
        <GroupExpenseForm
          key={expense.id}
          group={group}
          accounts={accounts}
          balances={balances}
          memberIncomes={memberIncomes}
          expense={expense}
          formId={FORM_ID}
          framed={false}
          showActions={false}
          stacked
          onSaved={close}
          onCancel={close}
          onSavingChange={setSaving}
        />
      ) : null}
    </Modal>
  );
}
