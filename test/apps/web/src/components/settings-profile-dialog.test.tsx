import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { SettingsProfileDialog } from '@web/components/settings-profile-dialog';

describe('diálogo de perfil', () => {
  it('muestra los valores actuales y el error del campo', () => {
    render(
      <SettingsProfileDialog
        open
        name="Adrián"
        currency="EUR"
        incomeDay="25"
        error="El nombre es obligatorio"
        saving={false}
        onNameChange={vi.fn()}
        onCurrencyChange={vi.fn()}
        onIncomeDayChange={vi.fn()}
        onClose={vi.fn()}
        onSave={vi.fn()}
      />,
    );

    expect(screen.getByRole('heading', { name: 'Editar perfil' })).toBeInTheDocument();
    expect(screen.getByLabelText('Nombre')).toHaveValue('Adrián');
    expect(screen.getByLabelText('Día del ingreso principal')).toHaveValue(25);
    expect(screen.getByText('El nombre es obligatorio')).toBeInTheDocument();
  });

  it('propaga los cambios y las acciones del pie', () => {
    const onNameChange = vi.fn();
    const onIncomeDayChange = vi.fn();
    const onClose = vi.fn();
    const onSave = vi.fn();
    render(
      <SettingsProfileDialog
        open
        name="Adrián"
        currency="EUR"
        incomeDay=""
        error={undefined}
        saving={false}
        onNameChange={onNameChange}
        onCurrencyChange={vi.fn()}
        onIncomeDayChange={onIncomeDayChange}
        onClose={onClose}
        onSave={onSave}
      />,
    );

    fireEvent.change(screen.getByLabelText('Nombre'), { target: { value: 'Ana' } });
    fireEvent.change(screen.getByLabelText('Día del ingreso principal'), {
      target: { value: '5' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }));
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }));

    expect(onNameChange).toHaveBeenCalledWith('Ana');
    expect(onIncomeDayChange).toHaveBeenCalledWith('5');
    expect(onSave).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
