'use client';

import { useState, type FormEvent } from 'react';
import { Button, Stack, TextField } from '@akari/ui';

/**
 * Única pantalla de clave que queda: aparece una vez para migrar un vault
 * antiguo con contraseña al desbloqueo por clave de dispositivo.
 */
export function VaultMigrationScreen({
  busy,
  error,
  onUnlock,
  onRecovery,
}: {
  busy: boolean;
  error: string | null;
  onUnlock: (passcode: string) => Promise<void>;
  onRecovery: (recoveryKey: string) => Promise<void>;
}) {
  const [mode, setMode] = useState<'passcode' | 'recovery'>('passcode');
  const [value, setValue] = useState('');

  const submit = (event: FormEvent) => {
    event.preventDefault();
    void (mode === 'passcode' ? onUnlock(value) : onRecovery(value));
  };

  return (
    <main className="flex min-h-dvh items-center justify-center bg-surface-sunken p-4">
      <form
        onSubmit={submit}
        className="w-full max-w-sm rounded-2xl border border-border-subtle bg-surface-default p-6"
      >
        <Stack gap={4}>
          <header className="flex flex-col gap-1">
            <p className="text-ui-11 uppercase tracking-overline text-text-tertiary">Akari</p>
            <h1 className="text-ui-24-bold text-text-primary">Última vez: abre tus datos</h1>
            <p className="text-ui-12 text-text-secondary">
              {mode === 'passcode'
                ? 'Tu espacio se creó con contraseña local. Introdúcela una vez para pasar el cifrado a este dispositivo; no volverá a pedirse.'
                : 'Introduce la clave de recuperación que guardaste con tu contraseña anterior.'}
            </p>
          </header>

          <TextField
            label={mode === 'passcode' ? 'Contraseña anterior' : 'Clave de recuperación'}
            type={mode === 'passcode' ? 'password' : 'text'}
            value={value}
            onChange={(event) => setValue(event.target.value)}
            autoComplete={mode === 'passcode' ? 'current-password' : 'off'}
            autoFocus
            required
          />
          {error ? (
            <p role="alert" className="text-ui-11 text-status-danger-text">
              {error}
            </p>
          ) : null}

          <Button type="submit" loading={busy} className="w-full">
            Continuar
          </Button>
          <Button
            type="button"
            variant="tertiary"
            size="sm"
            onClick={() => {
              setMode(mode === 'passcode' ? 'recovery' : 'passcode');
              setValue('');
            }}
          >
            {mode === 'passcode' ? 'Usar clave de recuperación' : 'Usar contraseña'}
          </Button>
        </Stack>
      </form>
    </main>
  );
}
