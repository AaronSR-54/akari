'use client';

import { Button, Logo, Modal } from '@akari/ui';
import { CloudAuthForm } from './cloud-auth-form';

export function CloudAuthDialog({
  open,
  onClose,
  defaultName = '',
  onConnected,
}: {
  open: boolean;
  onClose: () => void;
  defaultName?: string;
  onConnected?: () => void;
}) {
  return (
    <Modal open={open} onClose={onClose} title="Tu cuenta en la nube">
      {open ? (
        <div className="flex flex-col gap-1">
          <div className="mb-4 flex justify-center">
            <Logo format="expanded" size="M" />
          </div>
          <CloudAuthForm
            defaultName={defaultName}
            onCancel={onClose}
            onConnected={() => {
              onConnected?.();
              onClose();
            }}
          />
          <Button variant="tertiary" className="mt-2 w-full" onClick={onClose}>
            Continuar sin registrarte
          </Button>
        </div>
      ) : null}
    </Modal>
  );
}
