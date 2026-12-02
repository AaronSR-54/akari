'use client';

import { Button, Modal, SelectField, Stack, TextField } from '@akari/ui';
import { currencyOptions } from '../lib/options';

/** Diálogo de edición del perfil. */
export function SettingsProfileDialog({
  open,
  name,
  currency,
  incomeDay,
  error,
  saving,
  onNameChange,
  onCurrencyChange,
  onIncomeDayChange,
  onClose,
  onSave,
}: {
  open: boolean;
  name: string;
  currency: string;
  incomeDay: string;
  error: string | undefined;
  saving: boolean;
  onNameChange: (value: string) => void;
  onCurrencyChange: (value: string) => void;
  onIncomeDayChange: (value: string) => void;
  onClose: () => void;
  onSave: () => void;
}) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Editar perfil"
      footer={
        <>
          <Button variant="tertiary" onClick={onClose}>
            Cancelar
          </Button>
          <Button onClick={onSave} loading={saving}>
            Guardar
          </Button>
        </>
      }
    >
      <Stack gap={3}>
        <TextField
          label="Nombre"
          value={name}
          onChange={(event) => onNameChange(event.target.value)}
          error={error}
          help="Se muestra en tu perfil y en el acceso de usuario. Máximo 40 caracteres."
          maxLength={40}
          data-autofocus
        />
        <SelectField
          label="Divisa principal"
          value={currency}
          onValueChange={onCurrencyChange}
          options={currencyOptions}
          help="Se usará como divisa por defecto al crear nuevas cuentas."
        />
        <TextField
          label="Día del ingreso principal"
          type="number"
          min={1}
          max={31}
          value={incomeDay}
          onChange={(event) => onIncomeDayChange(event.target.value)}
          placeholder="Sin definir"
          help="Opcional. Entre 1 y 31; si el mes es más corto, se ajusta al último día."
        />
      </Stack>
    </Modal>
  );
}
