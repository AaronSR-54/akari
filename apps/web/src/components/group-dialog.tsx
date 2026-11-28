'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import type { Group } from '@akari/domain';
import { Button, Modal } from '@akari/ui';
import { GroupForm } from './forms/group-form';

const FORM_ID = 'group-dialog-form';

export function GroupDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);

  const close = () => {
    setSaving(false);
    onClose();
  };

  const created = (group: Group) => {
    close();
    router.push(`/grupos/${group.id}`);
  };

  return (
    <Modal
      open={open}
      onClose={close}
      title="Nuevo grupo"
      width="wide"
      footer={
        <>
          <Button variant="secondary" onClick={close} disabled={saving}>
            Cancelar
          </Button>
          <Button type="submit" form={FORM_ID} loading={saving}>
            Crear grupo
          </Button>
        </>
      }
    >
      {open ? (
        <GroupForm
          formId={FORM_ID}
          framed={false}
          showActions={false}
          onCancel={close}
          onCreated={created}
          onSavingChange={setSaving}
        />
      ) : null}
    </Modal>
  );
}
