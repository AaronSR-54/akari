'use client';

import type { RefObject } from 'react';
import { Button, Card, SectionHeader, SettingRow } from '@akari/ui';

/** Tarjeta de copia de seguridad, datos de ejemplo y borrado local. */
export function SettingsDataCard({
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
    <Card padding="md" className="flex flex-col gap-3">
      <SectionHeader title="Datos y copia" />
      <div className="flex flex-col">
        <SettingRow
          title="Exportar copia"
          description="Archivo JSON legible con todos los datos, sin cifrar"
          action={
            <Button variant="secondary" size="sm" aria-label="Exportar copia" onClick={onExport}>
              Exportar
            </Button>
          }
        />
        <SettingRow
          title="Importar copia"
          description={
            connected
              ? 'Desconecta la cuenta para importar: una copia local no debe sustituir la nube'
              : 'Restaura una copia exportada desde este u otro navegador'
          }
          action={
            <Button
              variant="secondary"
              size="sm"
              onClick={onImportClick}
              loading={importBusy}
              disabled={connected}
            >
              Importar
            </Button>
          }
        />
        <SettingRow
          title="Datos de ejemplo"
          description={
            connected
              ? 'Desconecta la cuenta para sustituir los datos locales por ejemplos'
              : 'Sustituye los datos actuales por cuentas, movimientos y grupos de ejemplo'
          }
          action={
            <Button variant="secondary" size="sm" onClick={onDemo} disabled={connected}>
              Cargar
            </Button>
          }
        />
        {demoSelectable ? (
          <SettingRow
            title="Modo demo"
            description={
              demoMode
                ? 'Base local aparte con datos de ejemplo. La nube está desactivada y tus datos reales no se tocan.'
                : 'Abre una base local aparte con datos de ejemplo y desactiva la nube. La app se recargará.'
            }
            action={
              <Button
                variant="secondary"
                size="sm"
                aria-label={demoMode ? 'Salir del modo demo' : 'Activar modo demo'}
                onClick={() => onDemoModeChange(!demoMode)}
              >
                {demoMode ? 'Salir' : 'Activar'}
              </Button>
            }
          />
        ) : null}
      </div>
      <input
        ref={fileRef}
        type="file"
        accept="application/json"
        className="sr-only"
        aria-label="Archivo de copia de seguridad"
        onChange={(event) => onImportFile(event.target.files?.[0] ?? null)}
      />
      <div className="rounded-xl bg-status-danger-soft/50 px-3">
        <SettingRow
          title="Borrar base local"
          description={
            connected
              ? 'Desconecta la cuenta para borrar la base local sin afectar a la nube'
              : 'Elimina los datos de este dispositivo. No se puede deshacer'
          }
          danger
          action={
            <Button variant="tertiary" size="sm" onClick={onReset} disabled={connected}>
              Borrar
            </Button>
          }
        />
      </div>
      <p className="text-ui-10 text-text-secondary">
        Exporta una copia antes de borrar o de cambiar de dispositivo. La copia no está cifrada.
      </p>
    </Card>
  );
}
