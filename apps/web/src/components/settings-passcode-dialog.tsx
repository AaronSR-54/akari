'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { Button, Modal, Stack, TextField } from '@akari/ui';
import { PASSCODE_MIN_LENGTH } from '@akari/data';

export function BackupPasscodeDialog({
  open,
  mode,
  busy,
  error,
  onClose,
  onSubmit,
}: {
  open: boolean;
  mode: 'export' | 'import' | null;
  busy: boolean;
  error: string | null;
  onClose: () => void;
  onSubmit: (passcode: string) => Promise<void>;
}) {
  const [passcode, setPasscode] = useState('');

  useEffect(() => {
    if (!open) setPasscode('');
  }, [open]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    void onSubmit(passcode);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={mode === 'import' ? 'Descifrar la copia' : 'Cifrar la copia'}
      footer={
        <>
          <Button variant="tertiary" onClick={onClose}>
            Cancelar
          </Button>
          <Button loading={busy} onClick={() => void onSubmit(passcode)}>
            {mode === 'import' ? 'Importar' : 'Exportar'}
          </Button>
        </>
      }
    >
      <form onSubmit={submit}>
        <Stack gap={3}>
          <p className="text-ui-12 text-text-secondary">
            {mode === 'import'
              ? 'Introduce la contraseña local con la que se exportó esta copia.'
              : 'La copia se cifrará con tu contraseña local. La necesitarás para restaurarla en otro dispositivo.'}
          </p>
          <TextField
            label="Contraseña local"
            type="password"
            value={passcode}
            onChange={(event) => setPasscode(event.target.value)}
            autoComplete="current-password"
            error={error ?? undefined}
            required
          />
          {error ? null : (
            <p className="text-ui-10 text-text-tertiary">
              Si cambias la contraseña, las copias anteriores seguirán pidiendo la contraseña con
              la que se exportaron.
            </p>
          )}
        </Stack>
      </form>
    </Modal>
  );
}

export function ChangePasscodeDialog({
  open,
  busy,
  error,
  onClose,
  onSubmit,
}: {
  open: boolean;
  busy: boolean;
  error: string | null;
  onClose: () => void;
  onSubmit: (current: string, next: string) => Promise<void>;
}) {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [repeat, setRepeat] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) {
      setCurrent('');
      setNext('');
      setRepeat('');
      setLocalError(null);
    }
  }, [open]);

  const submit = () => {
    if (next.length < PASSCODE_MIN_LENGTH) {
      setLocalError(`La contraseña nueva debe tener al menos ${PASSCODE_MIN_LENGTH} caracteres`);
      return;
    }
    if (next !== repeat) {
      setLocalError('Las contraseñas nuevas no coinciden');
      return;
    }
    setLocalError(null);
    void onSubmit(current, next);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Cambiar contraseña local"
      footer={
        <>
          <Button variant="tertiary" onClick={onClose}>
            Cancelar
          </Button>
          <Button loading={busy} onClick={submit}>
            Guardar
          </Button>
        </>
      }
    >
      <Stack gap={3}>
        <p className="text-ui-12 text-text-secondary">
          Cambiar la contraseña no vuelve a cifrar los datos ni invalida la clave de recuperación.
        </p>
        <TextField
          label="Contraseña actual"
          type="password"
          value={current}
          onChange={(event) => setCurrent(event.target.value)}
          autoComplete="current-password"
          required
        />
        <TextField
          label="Contraseña nueva"
          type="password"
          value={next}
          onChange={(event) => setNext(event.target.value)}
          autoComplete="new-password"
          required
        />
        <TextField
          label="Repite la contraseña nueva"
          type="password"
          value={repeat}
          onChange={(event) => setRepeat(event.target.value)}
          autoComplete="new-password"
          error={localError ?? undefined}
          required
        />
        {error ? <p className="text-ui-11 text-status-danger-text">{error}</p> : null}
      </Stack>
    </Modal>
  );
}
