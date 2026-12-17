'use client';

import type { Account, Group, GroupExpense } from '@akari/domain';
import { Button, Modal, SelectField } from '@akari/ui';
import { useRecurrences } from '../hooks';
import { useGroupExpenseDialog } from '../hooks/screens/use-group-expense-dialog';
import { GroupExpenseForm } from './forms/group-expense-form';

const FORM_ID = 'group-expense-dialog-form';

export function GroupExpenseDialog({
  group,
  groups,
  accounts,
  balances,
  memberIncomes,
  expense,
  open,
  onClose,
}: {
  /** Grupo fijo. Si falta, el modal pide elegir uno de `groups`. */
  group?: Group;
  groups?: Group[];
  accounts: Account[];
  balances?: Record<string, { minor: number } | undefined>;
  memberIncomes?: Record<string, number>;
  expense: GroupExpense | null;
  open: boolean;
  onClose: () => void;
}) {
  const {
    saving,
    setSaving,
    effectiveGroupId,
    setSelectedGroupId,
    selectingGroup,
    activeGroup,
    activeIncomes,
    noGroups,
    close,
    goToGroups,
    title,
    hasForm,
  } = useGroupExpenseDialog({ group, groups, memberIncomes, expense, onClose });
  const recurrences = useRecurrences();

  return (
    <Modal
      open={open}
      onClose={close}
      title={title}
      width="wide"
      footer={
        noGroups ? (
          <Button onClick={goToGroups}>Ir a grupos</Button>
        ) : (
          <Button type="submit" form={FORM_ID} loading={saving} disabled={!hasForm}>
            {expense ? 'Guardar cambios' : 'Guardar y repartir'}
          </Button>
        )
      }
    >
      {open ? (
        noGroups ? (
          <div className="flex flex-col gap-3">
            <p className="text-ui-14-strong text-text-primary">Todavía no hay grupos</p>
            <p className="text-ui-11 text-text-secondary">
              Crea un grupo con las personas con las que compartes gastos y vuelve para repartir el
              primero.
            </p>
          </div>
        ) : selectingGroup ? (
          !groups ? (
            <p className="text-ui-11 text-text-secondary">Cargando grupos…</p>
          ) : (
            <div className="flex flex-col gap-4">
              <SelectField
                label="Grupo"
                value={effectiveGroupId}
                onValueChange={setSelectedGroupId}
                options={[
                  ...(groups.length > 1 ? [{ value: '', label: 'Elige un grupo' }] : []),
                  ...groups.map((item) => ({
                    value: item.id,
                    label: `${item.name} · ${item.currency}`,
                  })),
                ]}
                disabled={groups.length === 0}
              />
              {activeGroup ? (
                <GroupExpenseForm
                  key={activeGroup.id}
                  group={activeGroup}
                  accounts={accounts}
                  balances={balances}
                  memberIncomes={activeIncomes}
                  recurrences={recurrences}
                  expense={expense ?? undefined}
                  formId={FORM_ID}
                  framed={false}
                  showActions={false}
                  stacked
                  onSaved={close}
                  onCancel={close}
                  onSavingChange={setSaving}
                />
              ) : (
                <p className="text-ui-11 text-text-secondary">
                  Elige un grupo para repartir el gasto.
                </p>
              )}
            </div>
          )
        ) : activeGroup ? (
          <GroupExpenseForm
            key={expense?.id ?? activeGroup.id}
            group={activeGroup}
            accounts={accounts}
            balances={balances}
            memberIncomes={activeIncomes}
            recurrences={recurrences}
            expense={expense ?? undefined}
            formId={FORM_ID}
            framed={false}
            showActions={false}
            stacked
            onSaved={close}
            onCancel={close}
            onSavingChange={setSaving}
          />
        ) : (
          <p className="text-ui-11 text-text-secondary">Cargando el grupo…</p>
        )
      ) : null}
    </Modal>
  );
}
