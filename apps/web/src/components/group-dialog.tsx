'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import type { Group } from '@akari/domain';
import { Button, Modal } from '@akari/ui';
import { GroupForm } from './forms/group-form';
import { GroupIncomeStep } from './group-income-step';

const FORM_ID = 'group-dialog-form';
const INCOME_FORM_ID = 'group-income-step-form';

export function GroupDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [createdGroup, setCreatedGroup] = useState<Group | null>(null);

  const finish = () => {
    const group = createdGroup;
    setCreatedGroup(null);
    setSaving(false);
    onClose();
    if (group) router.push(`/grupos/${group.id}`);
  };

  const close = () => {
    if (createdGroup) {
      finish();
      return;
    }
    setSaving(false);
    onClose();
  };

  const created = (group: Group) => {
    setSaving(false);
    setCreatedGroup(group);
  };

  return (
    <Modal
      open={open}
      onClose={close}
      title={createdGroup ? 'Selecciona los ingresos' : 'Nuevo grupo'}
      width="wide"
      footer={
        createdGroup ? (
          <Button type="submit" form={INCOME_FORM_ID} loading={saving}>
            Guardar y continuar
          </Button>
        ) : (
          <Button type="submit" form={FORM_ID} loading={saving}>
            Crear grupo
          </Button>
        )
      }
    >
      {open ? (
        createdGroup ? (
          <GroupIncomeStep
            group={createdGroup}
            formId={INCOME_FORM_ID}
            showActions={false}
            onSaved={finish}
            onSavingChange={setSaving}
          />
        ) : (
          <GroupForm
            formId={FORM_ID}
            framed={false}
            showActions={false}
            onCancel={close}
            onCreated={created}
            onSavingChange={setSaving}
          />
        )
      ) : null}
    </Modal>
  );
}
