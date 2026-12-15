'use client';

import type { Account, PlannedMovement } from '@akari/domain';
import { Button, Modal } from '@akari/ui';
import { PlannedMovementForm } from './forms/planned-movement-form';
import { usePlannedMovementDialog } from '../hooks/screens/use-planned-movement-dialog';

const FORM_ID = 'planned-movement-dialog-form';

export function PlannedMovementDialog({
  accounts,
  planned,
  defaultDate,
  settled = false,
  open,
  onClose,
}: {
  accounts: Account[];
  planned?: PlannedMovement;
  defaultDate?: string;
  settled?: boolean;
  open: boolean;
  onClose: () => void;
}) {
  const { saving, setSaving } = usePlannedMovementDialog();
  const editing = Boolean(planned);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editing ? 'Editar partida' : 'Nueva partida'}
      width="wide"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Cancelar
          </Button>
          <Button type="submit" form={FORM_ID} loading={saving}>
            {editing ? 'Guardar cambios' : 'Añadir partida'}
          </Button>
        </>
      }
    >
      {open ? (
        <PlannedMovementForm
          accounts={accounts}
          planned={planned}
          defaultDate={defaultDate}
          settled={settled}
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
