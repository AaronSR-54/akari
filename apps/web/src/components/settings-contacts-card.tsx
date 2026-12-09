'use client';

import { Button, Card, Icon, SectionHeader } from '@akari/ui';

export function SettingsContactsCard({ onOpen }: { onOpen: () => void }) {
  return (
    <Card padding="md" className="flex flex-col gap-2">
      <SectionHeader title="Contactos" />
      <p className="text-ui-11 text-text-secondary">
        Añade personas por QR o código. Cuando llegue la sincronización podrás compartir con ellas
        grupos y cuentas conjuntas.
      </p>
      <div>
        <Button
          variant="secondary"
          onClick={onOpen}
          icon={<Icon name="users" size={18} />}
        >
          Gestionar contactos
        </Button>
      </div>
    </Card>
  );
}
