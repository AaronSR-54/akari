'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { Button, Modal, Stack, TextField } from '@akari/ui';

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
              ? 'Introduce la contraseña de la copia con la que se exportó.'
              : 'La copia se cifrará con la contraseña de la copia. La necesitarás para restaurarla en otro dispositivo.'}
          </p>
          <TextField
            label="Contraseña de la copia"
            type="password"
            value={passcode}
            onChange={(event) => setPasscode(event.target.value)}
            autoComplete="current-password"
            error={error ?? undefined}
            required
          />
          {error ? null : (
            <p className="text-ui-10 text-text-tertiary">
              Cada copia conserva la contraseña con la que se exportó.
            </p>
          )}
        </Stack>
      </form>
    </Modal>
  );
}
