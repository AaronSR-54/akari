'use client';

import { useState } from 'react';
import type { Group } from '@akari/domain';
import { Button, Modal } from '@akari/ui';
import { GroupIncomeStep } from './group-income-step';

const FORM_ID = 'group-income-dialog-form';

export function GroupIncomeDialog({
  group,
  open,
  onClose,
}: {
  group: Group;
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
      open={open}
      onClose={close}
      title="Editar ingresos"
      width="wide"
      footer={
        <Button type="submit" form={FORM_ID} loading={saving}>
          Guardar ingresos
        </Button>
      }
    >
      {open ? (
        <GroupIncomeStep
          group={group}
          formId={FORM_ID}
          showActions={false}
          onSaved={close}
          onSavingChange={setSaving}
        />
      ) : null}
    </Modal>
  );
}
