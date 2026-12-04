'use client';

import type { RefObject } from 'react';
import { Badge, Button, Card, SelectPill, SettingRow, Switch, type ThemePreference } from '@akari/ui';

/** Panel de sistema: apariencia, cuenta, copias y datos locales. */
export function SettingsDataPanel({
  connected,
  encrypted,
  email,
  theme,
  shellMode,
  autoRegister,
  importBusy,
  fileRef,
  onThemeChange,
  onShellChange,
  onAutoRegisterChange,
  onSignOut,
  onExport,
  onImportClick,
  onImportFile,
  onDemo,
  onReset,
  onLock,
  onChangePasscode,
}: {
  connected: boolean;
  encrypted: boolean;
  email: string | null | undefined;
  theme: ThemePreference;
  shellMode: 'sidebar' | 'header';
  autoRegister: boolean;
  importBusy: boolean;
  fileRef: RefObject<HTMLInputElement | null>;
  onThemeChange: (value: ThemePreference) => void;
  onShellChange: (value: 'sidebar' | 'header') => void;
  onAutoRegisterChange: (checked: boolean) => void;
  onSignOut: () => void;
  onExport: () => void;
  onImportClick: () => void;
  onImportFile: (file: File | null) => void;
  onDemo: () => void;
  onReset: () => void;
  onLock: () => void;
  onChangePasscode: () => void;
}) {
  return (
    <Card padding="none" className="px-5 py-2">
      <div className="flex flex-col divide-y divide-border-subtle">
        <SettingRow
          title="Ubicación de los datos"
          description={
            connected
              ? 'IndexedDB cifrado en este dispositivo + copia en claro en Supabase'
              : encrypted
                ? 'Base local cifrada en este dispositivo · IndexedDB'
                : 'Base local en este dispositivo · IndexedDB, sin cifrar'
          }
          action={
            <Badge tone={connected ? 'positive' : 'neutral'}>
              {connected ? 'Local + nube' : 'Local'}
            </Badge>
          }
        />
        <SettingRow
          title="Apariencia"
          description={`Tema ${theme} · navegación ${shellMode === 'header' ? 'superior' : 'lateral'}`}
          action={
            <div className="flex flex-wrap justify-end gap-2">
              <SelectPill
                ariaLabel="Tema"
                value={theme}
                onChange={(value) => onThemeChange(value as ThemePreference)}
                options={[
                  { value: 'system', label: 'Sistema' },
                  { value: 'light', label: 'Claro' },
                  { value: 'dark', label: 'Oscuro' },
                ]}
              />
              <SelectPill
                ariaLabel="Navegación de escritorio"
                value={shellMode}
                onChange={(value) => onShellChange(value as 'sidebar' | 'header')}
                options={[
                  { value: 'sidebar', label: 'Sidebar' },
                  { value: 'header', label: 'Header' },
                ]}
              />
            </div>
          }
        />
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
        <SettingRow
          title="Sincronización en la nube"
          description={
            connected
              ? `Conectada como ${email ?? 'tu cuenta'}`
              : 'Opcional · conecta una cuenta para continuar en otro dispositivo'
          }
          action={
            <Badge tone={connected ? 'positive' : 'neutral'}>
              {connected ? 'Activa' : 'Sin conectar'}
            </Badge>
          }
        />
        {connected ? (
          <SettingRow
            title="Sesión"
            description="Cierra la sesión en este dispositivo. Los datos locales se conservan."
            action={
              <Button variant="tertiary" size="sm" onClick={onSignOut}>
                Cerrar sesión
              </Button>
            }
          />
        ) : null}
        <SettingRow
          title="Contraseña local"
          description={
            encrypted
              ? 'Protege IndexedDB y las copias. La nube la gestiona Supabase y Akari no guarda tu contraseña.'
              : connected
                ? 'La nube la gestiona Supabase; el espacio local aún no tiene contraseña'
                : 'Sin contraseña local en este espacio (modo demo o migración pendiente)'
          }
          action={
            encrypted ? (
              <div className="flex flex-wrap justify-end gap-2">
                <Button variant="tertiary" size="sm" onClick={onChangePasscode}>
                  Cambiar
                </Button>
                <Button variant="tertiary" size="sm" onClick={onLock}>
                  Bloquear ahora
                </Button>
              </div>
            ) : (
              <Badge tone={connected ? 'info' : 'warning'}>
                {connected ? 'Supabase' : 'Pendiente'}
              </Badge>
            )
          }
        />
        <SettingRow
          title="Exportar copia"
          description={
            encrypted
              ? 'Archivo cifrado con tu contraseña local'
              : 'Archivo JSON legible con todos los datos, sin cifrar'
          }
          action={
            <Button variant="secondary" size="sm" onClick={onExport}>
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
        <input
          ref={fileRef}
          type="file"
          accept="application/json"
          className="sr-only"
          aria-label="Archivo de copia de seguridad"
          onChange={(event) => onImportFile(event.target.files?.[0] ?? null)}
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
    </Card>
  );
}
