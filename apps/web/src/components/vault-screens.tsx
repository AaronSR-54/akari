'use client';

import { useState, type FormEvent } from 'react';
import { Banner, Button, Inline, Stack, TextField } from '@akari/ui';
import { PASSCODE_MIN_LENGTH, formatRecoveryKey } from '@akari/data';

export function VaultSetupScreen({
  plaintextRows,
  busy,
  error,
  onSubmit,
}: {
  plaintextRows: number;
  busy: boolean;
  error: string | null;
  onSubmit: (passcode: string) => Promise<void>;
}) {
  const [passcode, setPasscode] = useState('');
  const [repeat, setRepeat] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (passcode.length < PASSCODE_MIN_LENGTH) {
      setLocalError(`La contraseña debe tener al menos ${PASSCODE_MIN_LENGTH} caracteres`);
      return;
    }
    if (passcode !== repeat) {
      setLocalError('Las contraseñas no coinciden');
      return;
    }
    setLocalError(null);
    void onSubmit(passcode);
  };

  return (
    <main className="flex min-h-dvh items-center justify-center bg-surface-sunken p-4">
      <form
        onSubmit={submit}
        className="w-full max-w-md rounded-2xl border border-border-subtle bg-surface-default p-6"
      >
        <Stack gap={4}>
          <header className="flex flex-col gap-1">
            <p className="text-ui-11 uppercase tracking-overline text-text-tertiary">Seguridad</p>
            <h1 className="text-ui-24-bold text-text-primary">Protege tus datos</h1>
            <p className="text-ui-12 text-text-secondary">
              Akari cifra tus cuentas, movimientos y grupos en este dispositivo. La contraseña no
              se guarda ni se envía: sin ella o sin la clave de recuperación no se pueden abrir.
            </p>
          </header>

          {plaintextRows > 0 ? (
            <Banner tone="info" title="Se conservarán tus datos">
              Se van a cifrar {plaintextRows} registros que ya están en este dispositivo.
            </Banner>
          ) : null}

          <TextField
            label="Contraseña"
            type="password"
            value={passcode}
            onChange={(event) => setPasscode(event.target.value)}
            autoComplete="new-password"
            help={`Mínimo ${PASSCODE_MIN_LENGTH} caracteres. Cuanto más larga, mejor.`}
            required
          />
          <TextField
            label="Repite la contraseña"
            type="password"
            value={repeat}
            onChange={(event) => setRepeat(event.target.value)}
            autoComplete="new-password"
            error={localError ?? undefined}
            required
          />
          {error ? <p className="text-ui-11 text-status-danger-text">{error}</p> : null}

          <Banner tone="warning" title="No hay recuperación remota">
            Guarda la clave de recuperación que aparecerá después. Akari no puede recuperar tus
            datos si pierdes la contraseña y la clave.
          </Banner>

          <Button type="submit" loading={busy} className="w-full">
            Crear contraseña
          </Button>
        </Stack>
      </form>
    </main>
  );
}

export function VaultRecoveryKeyScreen({
  recoveryKey,
  onConfirm,
}: {
  recoveryKey: string;
  onConfirm: () => void;
}) {
  const [copied, setCopied] = useState(false);
  const [saved, setSaved] = useState(false);
  const formatted = formatRecoveryKey(recoveryKey);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(formatted);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <main className="flex min-h-dvh items-center justify-center bg-surface-sunken p-4">
      <section className="w-full max-w-md rounded-2xl border border-border-subtle bg-surface-default p-6">
        <Stack gap={4}>
          <header className="flex flex-col gap-1">
            <p className="text-ui-11 uppercase tracking-overline text-text-tertiary">Seguridad</p>
            <h1 className="text-ui-24-bold text-text-primary">Tu clave de recuperación</h1>
            <p className="text-ui-12 text-text-secondary">
              Esta clave abre tus datos si olvidas la contraseña. Se muestra una sola vez.
            </p>
          </header>

          <p className="select-all rounded-xl border border-border-subtle bg-surface-sunken px-4 py-3 font-mono text-ui-14 text-text-primary">
            {formatted}
          </p>

          <Inline className="justify-between">
            <Button variant="secondary" size="sm" onClick={() => void copy()}>
              Copiar clave
            </Button>
            <span className="text-ui-10 text-text-tertiary" role="status">
              {copied ? 'Copiada al portapapeles' : 'Guárdala fuera de este dispositivo'}
            </span>
          </Inline>

          <label className="flex items-start gap-2 text-ui-12 text-text-secondary">
            <input
              type="checkbox"
              checked={saved}
              onChange={(event) => setSaved(event.target.checked)}
              className="mt-0.5"
            />
            He guardado la clave en un lugar seguro y entiendo que sin ella no hay recuperación.
          </label>

          <Button onClick={onConfirm} disabled={!saved} className="w-full">
            Continuar
          </Button>
        </Stack>
      </section>
    </main>
  );
}

export function VaultUnlockScreen({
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
            <h1 className="text-ui-24-bold text-text-primary">Desbloquea tus datos</h1>
            <p className="text-ui-12 text-text-secondary">
              {mode === 'passcode'
                ? 'Introduce tu contraseña local para continuar.'
                : 'Introduce la clave de recuperación que guardaste al crear la contraseña.'}
            </p>
          </header>

          <TextField
            label={mode === 'passcode' ? 'Contraseña local' : 'Clave de recuperación'}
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
            Desbloquear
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

export function VaultNewPasscodeScreen({
  busy,
  error,
  onSubmit,
}: {
  busy: boolean;
  error: string | null;
  onSubmit: (passcode: string) => Promise<void>;
}) {
  const [passcode, setPasscode] = useState('');
  const [repeat, setRepeat] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (passcode.length < PASSCODE_MIN_LENGTH) {
      setLocalError(`La contraseña debe tener al menos ${PASSCODE_MIN_LENGTH} caracteres`);
      return;
    }
    if (passcode !== repeat) {
      setLocalError('Las contraseñas no coinciden');
      return;
    }
    setLocalError(null);
    void onSubmit(passcode);
  };

  return (
    <main className="flex min-h-dvh items-center justify-center bg-surface-sunken p-4">
      <form
        onSubmit={submit}
        className="w-full max-w-sm rounded-2xl border border-border-subtle bg-surface-default p-6"
      >
        <Stack gap={4}>
          <header className="flex flex-col gap-1">
            <h1 className="text-ui-24-bold text-text-primary">Crea una contraseña nueva</h1>
            <p className="text-ui-12 text-text-secondary">
              Has entrado con la clave de recuperación. Elige una contraseña para las próximas
              veces.
            </p>
          </header>
          <TextField
            label="Contraseña nueva"
            type="password"
            value={passcode}
            onChange={(event) => setPasscode(event.target.value)}
            autoComplete="new-password"
            required
          />
          <TextField
            label="Repite la contraseña"
            type="password"
            value={repeat}
            onChange={(event) => setRepeat(event.target.value)}
            autoComplete="new-password"
            error={localError ?? undefined}
            required
          />
          {error ? <p className="text-ui-11 text-status-danger-text">{error}</p> : null}
          <Button type="submit" loading={busy} className="w-full">
            Guardar contraseña
          </Button>
        </Stack>
      </form>
    </main>
  );
}
