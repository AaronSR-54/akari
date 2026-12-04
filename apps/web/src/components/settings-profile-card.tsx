'use client';

import { Avatar, Button, Card, DetailField, SectionHeader } from '@akari/ui';
import { defaultProfile, initialsFromName } from '../lib/profile';

/** Tarjeta de solo lectura con el perfil actual y su acción de edición. */
export function SettingsProfileCard({
  profileName,
  primaryCurrency,
  primaryIncomeDay,
  onEdit,
}: {
  profileName: string;
  primaryCurrency: string | undefined;
  primaryIncomeDay: number | null | undefined;
  onEdit: () => void;
}) {
  return (
    <Card padding="md" className="flex h-full flex-col gap-4" data-profile="panel">
      <SectionHeader
        title="Perfil"
        action={
          <Button variant="tertiary" size="sm" onClick={onEdit}>
            Editar
          </Button>
        }
      />
      <div className="flex items-center gap-3">
        <Avatar size="md" initials={initialsFromName(profileName)} label={profileName} />
        <div className="min-w-0">
          <p className="truncate text-ui-16-bold text-text-primary">{profileName}</p>
          <p className="text-ui-10 text-text-secondary">{defaultProfile.subtitle}</p>
        </div>
      </div>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <DetailField label="Divisa principal" value={primaryCurrency ?? 'EUR'} />
        <DetailField
          label="Ingreso principal"
          value={
            primaryIncomeDay == null ? 'Sin definir' : `el día ${primaryIncomeDay} de cada mes`
          }
        />
      </div>
      <p className="mt-auto text-ui-10 text-text-secondary">
        Se sincroniza con tu perfil si hay una cuenta conectada. La foto se representa con
        iniciales y no se almacenan imágenes.
      </p>
    </Card>
  );
}
