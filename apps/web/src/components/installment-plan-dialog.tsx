'use client';

import { useState } from 'react';
import type { Account, InstallmentPlan } from '@akari/domain';
import { Button, Icon, Modal } from '@akari/ui';
import { InstallmentPlanForm } from './forms/installment-plan-form';

const FORM_ID = 'installment-plan-dialog-form';

export function InstallmentPlanDialog({
  accounts,
  account,
  plan,
  open,
  onClose,
  onFinish,
  onDelete,
}: {
  accounts: Account[];
  /** Cuenta fija al crear desde una cuenta. */
  account?: Account;
  /** Plan que se edita; sin él la modal crea uno nuevo. */
  plan?: InstallmentPlan;
  open: boolean;
  onClose: () => void;
  /** Acciones destructivas del plan, disponibles dentro de la edición. */
  onFinish?: () => void;
  onDelete?: () => void;
}) {
  const [saving, setSaving] = useState(false);
  const editing = Boolean(plan);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editing ? 'Editar plan de plazos' : 'Nuevo plan de plazos'}
      width="wide"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Cancelar
          </Button>
          <Button type="submit" form={FORM_ID} loading={saving}>
            {editing ? 'Guardar cambios' : 'Crear plan'}
          </Button>
        </>
      }
    >
      {open ? (
        <div className="flex flex-col gap-4">
          <InstallmentPlanForm
            accounts={accounts}
            account={account}
            plan={plan}
            formId={FORM_ID}
            showActions={false}
            framed={false}
            onSaved={onClose}
            onCancel={onClose}
            onSavingChange={setSaving}
          />
          {plan && (onFinish || onDelete) ? (
            <div className="flex flex-wrap items-center gap-2 border-t border-border-subtle pt-3">
              {onFinish && !plan.finishedAt ? (
                <Button variant="tertiary" size="sm" onClick={onFinish} disabled={saving}>
                  Finalizar plan
                </Button>
              ) : null}
              {onDelete ? (
                <button
                  type="button"
                  onClick={onDelete}
                  disabled={saving}
                  className="inline-flex h-10 items-center gap-2 rounded-full px-4 text-ui-14-strong text-status-danger-text transition-colors duration-fast hover:bg-status-danger-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:cursor-not-allowed disabled:text-text-disabled"
                >
                  <Icon name="trash" size={16} />
                  Eliminar plan
                </button>
              ) : null}
            </div>
          ) : null}
        </div>
      ) : null}
    </Modal>
  );
}
