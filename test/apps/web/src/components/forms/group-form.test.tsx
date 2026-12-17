import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const push = vi.hoisted(() => vi.fn());

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push, back: vi.fn() }),
}));

vi.mock('@web/components/providers', () => ({
  useData: () => ({ repositories: {} }),
}));

vi.mock('@web/hooks', () => ({
  useAccounts: () => [
    {
      id: 'acc_1',
      name: 'Cuenta diaria',
      type: 'personal',
      currency: 'EUR',
      initialBalanceMinor: 0,
      includeInTotal: true,
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    },
  ],
  useRecurrences: () => [
    {
      id: 'rec_1',
      accountId: 'acc_1',
      type: 'income',
      amountMinor: 240000,
      currency: 'EUR',
      concept: 'Nómina',
      category: 'Ingresos',
      frequency: 'monthly',
      nextDate: '2026-12-01',
      createdAt: '2026-01-01T00:00:00.000Z',
    },
    {
      id: 'rec_2',
      accountId: 'acc_1',
      type: 'income',
      amountMinor: 60000,
      currency: 'EUR',
      concept: 'Alquiler',
      category: 'Ingresos',
      frequency: 'monthly',
      nextDate: '2026-12-01',
      createdAt: '2026-01-01T00:00:00.000Z',
    },
  ],
  useContacts: () => [
    {
      id: 'ct_1',
      name: 'Eva',
      inviteCode: '12345678',
      source: 'manual',
      status: 'pending',
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    },
  ],
  useSettings: () => ({ displayName: 'Marta' }),
}));

vi.mock('@akari/ui', async () => {
  const actual = await vi.importActual<typeof import('@akari/ui')>('@akari/ui');
  return { ...actual, useToast: () => ({ toast: vi.fn() }) };
});

vi.mock('@akari/domain', async () => {
  const actual = await vi.importActual<typeof import('@akari/domain')>('@akari/domain');
  return { ...actual, createGroup: vi.fn() };
});

import { createGroup, type Group } from '@akari/domain';
import { GroupDialog } from '@web/components/group-dialog';
import { GroupForm } from '@web/components/forms/group-form';

const create = vi.mocked(createGroup);

const created: Group = {
  id: 'grp_1',
  name: 'Viaje',
  currency: 'EUR',
  members: [
    { id: 'mem_1', name: 'Marta', role: 'admin', isSelf: true },
    { id: 'mem_2', name: 'Luis', role: 'editor' },
  ],
  settlementAccountId: null,
  createdAt: '2026-11-28T00:00:00.000Z',
  updatedAt: '2026-11-28T00:00:00.000Z',
};

describe('GroupForm', () => {
  beforeEach(() => {
    create.mockReset().mockResolvedValue(created);
    push.mockReset();
  });

  it('precarga tu perfil y guarda el ingreso del resto de miembros', async () => {
    const user = userEvent.setup();
    render(<GroupForm />);

    expect(screen.getByRole('textbox', { name: 'Tú' })).toHaveValue('Marta');
    expect(screen.getByRole('textbox', { name: 'Tú' })).toHaveAttribute('readonly');
    await user.type(screen.getByRole('textbox', { name: /Nombre del grupo/ }), 'Piso');
    await user.type(screen.getByRole('textbox', { name: 'Miembro 2' }), 'Luis');
    const incomes = screen.getAllByLabelText(/Ingreso mensual/);
    await user.type(incomes[1]!, '1400');

    await user.click(screen.getByRole('button', { name: 'Crear grupo' }));

    await waitFor(() =>
      expect(create).toHaveBeenCalledWith(
        {},
        {
          name: 'Piso',
          currency: 'EUR',
          members: [
            { name: 'Marta', role: 'admin', isSelf: true },
            { name: 'Luis', role: 'editor', monthlyIncomeMinor: 140000 },
          ],
        },
      ),
    );
  });

  it('usa el ingreso automático de la cuenta vinculada', async () => {
    const user = userEvent.setup();
    render(<GroupForm />);

    await user.type(screen.getByRole('textbox', { name: /Nombre del grupo/ }), 'Piso');
    await user.type(screen.getByRole('textbox', { name: 'Miembro 2' }), 'Luis');

    const accountSelects = screen.getAllByRole('combobox', { name: 'Cuenta de la app' });
    await user.click(accountSelects[0]!);
    await user.click(screen.getByRole('option', { name: /Cuenta diaria/ }));

    expect(screen.getByText('2.400,00 €/mes')).toBeVisible();
    expect(screen.getAllByLabelText(/Ingreso mensual/)).toHaveLength(1);
    expect(screen.queryByRole('checkbox')).toBeNull();

    await user.click(screen.getByRole('button', { name: 'Crear grupo' }));

    await waitFor(() =>
      expect(create).toHaveBeenCalledWith(
        {},
        {
          name: 'Piso',
          currency: 'EUR',
          members: [
            { name: 'Marta', role: 'admin', isSelf: true, accountId: 'acc_1' },
            { name: 'Luis', role: 'editor' },
          ],
        },
      ),
    );
  });

  it('valida dos miembros, añade desde contactos y no deja quitarte', async () => {
    const user = userEvent.setup();
    render(<GroupForm />);

    await user.click(screen.getByRole('button', { name: 'Crear grupo' }));
    expect(screen.getByText('El nombre del grupo es obligatorio')).toBeVisible();
    expect(screen.getByText('Añade al menos dos miembros')).toBeVisible();
    expect(create).not.toHaveBeenCalled();

    await user.type(screen.getByRole('textbox', { name: /Nombre del grupo/ }), 'Viaje');
    await user.type(screen.getByRole('textbox', { name: 'Miembro 2' }), 'Luis');
    expect(screen.getByRole('button', { name: 'Quitar miembro 1' })).toBeDisabled();

    await user.click(screen.getByRole('combobox', { name: 'Añadir desde contactos' }));
    await user.click(screen.getByRole('option', { name: 'Eva' }));
    expect(screen.getByRole('textbox', { name: 'Miembro 3' })).toHaveValue('Eva');
    expect(screen.getByRole('textbox', { name: 'Miembro 3' })).toHaveAttribute('readonly');
    expect(screen.getByRole('button', { name: 'Quitar miembro 3' })).toBeEnabled();

    await user.click(screen.getByRole('button', { name: 'Quitar miembro 3' }));
    expect(screen.queryByRole('textbox', { name: 'Miembro 3' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Quitar miembro 1' })).toBeDisabled();

    await user.click(screen.getByRole('button', { name: 'Crear grupo' }));
    await waitFor(() =>
      expect(create).toHaveBeenCalledWith(
        {},
        {
          name: 'Viaje',
          currency: 'EUR',
          members: [
            { name: 'Marta', role: 'admin', isSelf: true },
            { name: 'Luis', role: 'editor' },
          ],
        },
      ),
    );
    expect(push).toHaveBeenCalledWith('/grupos/grp_1');
  });
});

describe('GroupDialog', () => {
  beforeEach(() => {
    create.mockReset().mockResolvedValue(created);
    push.mockReset();
  });

  it('muestra el título, las acciones en el pie y un único botón de crear', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(<GroupDialog open onClose={onClose} />);

    const dialog = screen.getByRole('dialog', { name: 'Nuevo grupo' });
    expect(within(dialog).getAllByRole('button', { name: 'Crear grupo' })).toHaveLength(1);
    expect(within(dialog).queryByRole('button', { name: 'Cancelar' })).toBeNull();
    expect(within(dialog).getByRole('button', { name: 'Cerrar' })).toBeVisible();

    await user.type(within(dialog).getByRole('textbox', { name: /Nombre del grupo/ }), 'Viaje');
    await user.type(within(dialog).getByRole('textbox', { name: 'Miembro 2' }), 'Luis');
    await user.click(within(dialog).getByRole('button', { name: 'Crear grupo' }));

    await waitFor(() =>
      expect(screen.getByRole('dialog', { name: 'Selecciona los ingresos' })).toBeVisible(),
    );
    expect(onClose).not.toHaveBeenCalled();
    expect(push).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: 'Guardar y continuar' }));
    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(push).toHaveBeenCalledWith('/grupos/grp_1');
  });
});
