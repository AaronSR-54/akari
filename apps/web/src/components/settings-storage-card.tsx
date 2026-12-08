'use client';

import { Badge, Card, SectionHeader } from '@akari/ui';
import { formatBytes, storageUsagePercent } from '../lib/format';
import type { StorageStatus } from '../lib/storage-error';

/** Tarjeta con el estado y el uso del almacenamiento local. */
export function SettingsStorageCard({ storage }: { storage: StorageStatus | null }) {
  const usagePercent = storageUsagePercent(storage?.usage ?? null, storage?.quota ?? null);

  return (
    <Card padding="md" className="flex flex-col gap-3">
      <SectionHeader
        title="Almacenamiento"
        action={
          <Badge tone={storage?.available ? 'positive' : 'negative'}>
            {storage?.available ? 'Disponible' : 'No disponible'}
          </Badge>
        }
      />
      <div>
        <p className="text-ui-11 text-text-secondary">Uso local</p>
        <p className="font-tabular text-ui-24-bold text-text-primary">
          {formatBytes(storage?.usage ?? null)}
          <span className="ml-1.5 text-ui-11 font-normal text-text-secondary">
            de {formatBytes(storage?.quota ?? null)}
          </span>
        </p>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-surface-sunken">
          <div
            className="h-full rounded-full bg-accent-default"
            style={{ width: `${Math.max(4, usagePercent)}%` }}
          />
        </div>
        <p className="mt-2 text-ui-10 text-text-secondary">
          {storage?.persisted === null || storage?.persisted === undefined
            ? 'Persistencia no confirmada'
            : storage.persisted
              ? 'Persistencia concedida'
              : 'Persistencia no concedida'}
        </p>
      </div>
      <p className="text-ui-10 text-text-secondary">
        {storage?.message ?? 'Comprobando almacenamiento…'}
      </p>
    </Card>
  );
}
