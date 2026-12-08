'use client';

import { Card, Inline, SectionHeader } from '@akari/ui';
import { DEVIATIONS_DOCS_URL } from '../lib/external-links';
import { formatBytes, storageUsagePercent } from '../lib/format';
import type { StorageStatus } from '../lib/storage-error';

/** Columna derecha de Ajustes: estado, copia cifrada y límites. */
export function SettingsStorageCards({
  storage,
  encrypted,
}: {
  storage: StorageStatus | null;
  encrypted: boolean;
}) {
  const usagePercent = storageUsagePercent(storage?.usage ?? null, storage?.quota ?? null);

  return (
    <div className="flex flex-col gap-4">
      <Card padding="md" className="flex flex-col gap-1.5">
        <p className="text-ui-11 text-text-secondary">Estado del almacenamiento</p>
        <p
          className={
            storage?.available
              ? 'text-ui-24-bold text-text-primary'
              : 'text-ui-24-bold text-status-danger-text'
          }
        >
          {storage?.available ? 'Disponible' : 'No disponible'}
        </p>
        <p className="text-ui-10 text-text-secondary">
          {formatBytes(storage?.usage ?? null)} de {formatBytes(storage?.quota ?? null)} ·{' '}
          {storage?.persisted === null || storage?.persisted === undefined
            ? 'persistencia no confirmada'
            : storage.persisted
              ? 'persistencia concedida'
              : 'persistencia no concedida'}
        </p>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-surface-sunken">
          <div
            className="h-full rounded-full bg-accent-default"
            style={{ width: `${Math.max(4, usagePercent)}%` }}
          />
        </div>
        <p className="mt-2 text-ui-10 text-text-secondary">
          {storage?.message ?? 'Comprobando almacenamiento…'}
        </p>
      </Card>

      <Card padding="md" className="flex flex-col gap-1.5">
        <p className="text-ui-11 text-text-secondary">Copia de seguridad</p>
        <p className="text-ui-24-bold text-text-primary">
          {encrypted ? 'Cifrada' : 'Sin cifrar'}
        </p>
        <p className="text-ui-10 text-text-secondary">
          {encrypted
            ? 'Se abre con tu contraseña local. Si la cambias, las copias anteriores seguirán pidiendo la contraseña con la que se exportaron.'
            : 'El archivo se puede leer con cualquier editor. Guárdalo en un lugar seguro.'}
        </p>
      </Card>

      <Card padding="md" className="flex flex-col gap-1.5">
        <SectionHeader title="Límites de esta fase" />
        <p className="text-ui-10 text-text-secondary">
          Sin cifrado de extremo a extremo ni app móvil. IndexedDB y las copias están cifradas en
          este dispositivo; si conectas una cuenta, Supabase recibe las filas en claro. Los
          contactos son locales: compartir grupos y cuentas conjuntas llegará en un cambio
          posterior.
        </p>
        <Inline className="pt-1">
          <a
            href={DEVIATIONS_DOCS_URL}
            className="text-ui-11-strong text-accent-strong underline-offset-4 hover:underline"
            target="_blank"
            rel="noreferrer"
          >
            Leer desviaciones
          </a>
        </Inline>
      </Card>
    </div>
  );
}
