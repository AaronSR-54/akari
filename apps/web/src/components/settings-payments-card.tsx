'use client';

import { Card, SectionHeader, SettingRow, Switch } from '@akari/ui';

/** Tarjeta de comportamiento de los pagos periódicos. */
export function SettingsPaymentsCard({
  autoRegister,
  onAutoRegisterChange,
}: {
  autoRegister: boolean;
  onAutoRegisterChange: (checked: boolean) => void;
}) {
  return (
    <Card padding="md" className="flex flex-col gap-1">
      <SectionHeader title="Pagos" />
      <SettingRow
        title="Registro automático de pagos"
        description={
          autoRegister
            ? 'Los pagos periódicos y las cuotas se registran solos al llegar su fecha; las ocurrencias anteriores al alta no cuentan'
            : 'Los pagos se registran a mano desde los avisos cuando llega su fecha'
        }
        action={
          <Switch
            checked={autoRegister}
            onChange={onAutoRegisterChange}
            label="Registro automático de pagos"
            hideLabel
          />
        }
      />
    </Card>
  );
}
