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
  onFinish,
  onTogglePause,
}: {
  accounts: Account[];
  /** Cuenta fija al crear desde una cuenta. */
  account?: Account;
  /** Recurrencia existente: abre el diálogo en modo edición. */
  recurrence?: Recurrence;
  open: boolean;
  onClose: () => void;
  /** Abre la confirmación de finalización desde el detalle. */
  onFinish?: () => void;
  /** Pausa o reanuda la recurrencia desde la edición. */
  onTogglePause?: () => void;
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
        <div className="flex w-full flex-wrap items-center justify-between gap-2">
          {editing ? (
            <div className="flex flex-wrap items-center gap-2">
              {onTogglePause ? (
                <Button variant="tertiary" onClick={onTogglePause}>
                  {recurrence?.paused ? 'Reanudar' : 'Pausar'}
                </Button>
              ) : null}
              {onFinish ? (
                <Button variant="tertiary" onClick={onFinish}>
                  Finalizar recurrencia
                </Button>
              ) : null}
            </div>
          ) : (
            <span />
          )}
          <Button type="submit" form={FORM_ID} loading={saving}>
            {editing ? 'Guardar cambios' : 'Crear recurrencia'}
          </Button>
        </div>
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
