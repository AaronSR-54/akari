'use client';

import { useState } from 'react';
import type { Account, Recurrence } from '@akari/domain';
import { Button, Modal } from '@akari/ui';
import { RecurrenceForm } from './forms/recurrence-form';

const FORM_ID = 'recurrence-dialog-form';

export function RecurrenceDialog({
  accounts,
  account,
  recurrence,
  open,
  onClose,
}: {
  accounts: Account[];
  /** Cuenta fija al crear desde una cuenta. */
  account?: Account;
  /** Recurrencia existente: abre el diálogo en modo edición. */
  recurrence?: Recurrence;
  open: boolean;
  onClose: () => void;
}) {
  const [saving, setSaving] = useState(false);
  const editing = Boolean(recurrence);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editing ? 'Editar recurrencia' : 'Nueva recurrencia'}
      width="wide"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Cancelar
          </Button>
          <Button type="submit" form={FORM_ID} loading={saving}>
            {editing ? 'Guardar cambios' : 'Crear recurrencia'}
          </Button>
        </>
      }
    >
      {open ? (
        <RecurrenceForm
          accounts={accounts}
          account={account}
          recurrence={recurrence}
          formId={FORM_ID}
          showActions={false}
          framed={false}
          onSaved={onClose}
          onCancel={onClose}
          onSavingChange={setSaving}
        />
      ) : null}
    </Modal>
  );
}
