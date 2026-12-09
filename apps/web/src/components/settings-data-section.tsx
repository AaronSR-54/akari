'use client';

import type { ReactNode, RefObject } from 'react';
import {
  Button,
  Card,
  IconArrows,
  IconDownload,
  IconPlay,
  IconTrash,
  IconUpload,
  SectionHeader,
  cn,
} from '@akari/ui';

function DataActionRow({
  icon,
  title,
  description,
  danger = false,
  children,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  danger?: boolean;
  children: ReactNode;
}) {
  return (
    <div
      className={cn(
        'flex items-center gap-3 px-4 py-3.5 transition-colors duration-fast',
        danger ? 'bg-status-danger-soft' : 'hover:bg-surface-sunken',
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          'grid h-10 w-10 shrink-0 place-items-center rounded-full',
          danger
            ? 'bg-surface-canvas text-status-danger-text'
            : 'bg-surface-sunken text-text-secondary',
        )}
      >
        {icon}
      </span>
      <div className="min-w-0 flex-1">
        <p
          className={cn(
            'text-ui-14-strong',
            danger ? 'text-status-danger-text' : 'text-text-primary',
          )}
        >
          {title}
        </p>
        <p className={cn('text-ui-11', danger ? 'text-status-danger-text' : 'text-text-secondary')}>
          {description}
        </p>
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}

/** Sección de copia de seguridad, datos de ejemplo, modo demo y borrado local. */
export function SettingsDataSection({
  connected,
  importBusy,
  fileRef,
  demoSelectable,
  demoMode,
  onDemoModeChange,
  onExport,
  onImportClick,
  onImportFile,
  onDemo,
  onReset,
}: {
  connected: boolean;
  importBusy: boolean;
  fileRef: RefObject<HTMLInputElement | null>;
  demoSelectable: boolean;
  demoMode: boolean;
  onDemoModeChange: (enabled: boolean) => void;
  onExport: () => void;
  onImportClick: () => void;
  onImportFile: (file: File | null) => void;
  onDemo: () => void;
  onReset: () => void;
}) {
  return (
    <section className="flex flex-col gap-3">
      <SectionHeader title="Datos y copia" />
      <Card padding="none" className="overflow-hidden">
        <div className="flex flex-col divide-y divide-border-subtle">
          <DataActionRow
            icon={<IconDownload size={18} />}
            title="Exportar copia"
            description="Archivo JSON cifrado con una contraseña propia de la copia."
          >
            <Button variant="secondary" size="sm" aria-label="Exportar copia" onClick={onExport}>
              Exportar
            </Button>
          </DataActionRow>

          <DataActionRow
            icon={<IconUpload size={18} />}
            title="Importar copia"
            description={
              connected
                ? 'Desconecta la cuenta para importar: una copia local no debe sustituir la nube.'
                : 'Restaura una copia cifrada o un JSON antiguo desde este u otro navegador.'
            }
          >
            <Button
              variant="secondary"
              size="sm"
              onClick={onImportClick}
              loading={importBusy}
              disabled={connected}
            >
              Importar
            </Button>
          </DataActionRow>

          <DataActionRow
            icon={<IconArrows size={18} />}
            title="Datos de ejemplo"
            description={
              connected
                ? 'Desconecta la cuenta para sustituir los datos locales por ejemplos.'
                : 'Sustituye los datos actuales por cuentas, movimientos y grupos de ejemplo.'
            }
          >
            <Button variant="secondary" size="sm" onClick={onDemo} disabled={connected}>
              Cargar
            </Button>
          </DataActionRow>

          {demoSelectable ? (
            <DataActionRow
              icon={<IconPlay size={18} />}
              title="Modo demo"
              description={
                demoMode
                  ? 'Base local aparte con datos de ejemplo. La nube está desactivada y tus datos reales no se tocan.'
                  : 'Abre una base local aparte con datos de ejemplo y desactiva la nube. La app se recargará.'
              }
            >
              <Button
                variant="secondary"
                size="sm"
                aria-label={demoMode ? 'Salir del modo demo' : 'Activar modo demo'}
                onClick={() => onDemoModeChange(!demoMode)}
              >
                {demoMode ? 'Salir' : 'Activar'}
              </Button>
            </DataActionRow>
          ) : null}

          <DataActionRow
            danger
            icon={<IconTrash size={18} />}
            title="Borrar base local"
            description={
              connected
                ? 'Desconecta la cuenta para borrar la base local sin afectar a la nube.'
                : 'Elimina los datos de este dispositivo. No se puede deshacer.'
            }
          >
            <Button variant="tertiary" size="sm" onClick={onReset} disabled={connected}>
              Borrar
            </Button>
          </DataActionRow>
        </div>
      </Card>
      <input
        ref={fileRef}
        type="file"
        accept="application/json"
        className="sr-only"
        aria-label="Archivo de copia de seguridad"
        onChange={(event) => onImportFile(event.target.files?.[0] ?? null)}
      />
      <p className="text-ui-10 text-text-secondary">
        Exporta una copia antes de borrar o de cambiar de dispositivo. La copia se cifra con una contraseña exclusiva de la copia.
      </p>
    </section>
  );
}
