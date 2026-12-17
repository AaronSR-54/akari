import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { Account, Group } from '@akari/domain';

vi.mock('@web/hooks', () => ({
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
}));

vi.mock('@web/components/providers', () => ({
  useData: () => ({ repositories: {} }),
}));

vi.mock('@akari/ui', async () => {
  const actual = await vi.importActual<typeof import('@akari/ui')>('@akari/ui');
  return { ...actual, useToast: () => ({ toast: vi.fn() }) };
});

import { GroupMembersDialog } from '@web/components/group-members-dialog';

const account: Account = {
  id: 'acc_1',
  name: 'Cuenta diaria',
  type: 'personal',
  currency: 'EUR',
  initialBalanceMinor: 0,
  includeInTotal: true,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

const group: Group = {
  id: 'grp_1',
  name: 'Piso',
  currency: 'EUR',
  members: [
    { id: 'mem_1', name: 'Adriana', role: 'admin', isSelf: true },
    { id: 'mem_2', name: 'Luis', role: 'editor' },
  ],
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

const linkedGroup: Group = {
  ...group,
  members: [
    { id: 'mem_1', name: 'Adriana', role: 'admin', isSelf: true },
    { id: 'mem_2', name: 'Luis', role: 'editor', accountId: 'acc_1' },
  ],
};

function actions() {
  return {
    changeRole: vi.fn(),
    changeMemberAccount: vi.fn(),
    addMember: vi.fn().mockResolvedValue(undefined),
  };
}

describe('GroupMembersDialog', () => {
  it('marca tu perfil y añade un contacto guardado', async () => {
    const user = userEvent.setup();
    const memberActions = actions();
    render(
      <GroupMembersDialog
        group={group}
        accounts={[]}
        balances={{}}
        memberIncomes={{}}
        actions={memberActions}
        open
        onClose={vi.fn()}
      />,
    );

    expect(screen.getByText('Tú', { exact: true })).toBeVisible();
    expect(screen.getByLabelText('Ingreso mensual de Luis')).toBeVisible();

    await user.click(screen.getByRole('combobox', { name: 'Añadir desde contactos' }));
    await user.click(screen.getByRole('option', { name: 'Eva' }));

    expect(memberActions.addMember).toHaveBeenCalledWith('Eva');
  });

  it('muestra el ingreso de la cuenta en solo lectura y sin casillas', () => {
    const memberActions = actions();
    render(
      <GroupMembersDialog
        group={linkedGroup}
        accounts={[account]}
        balances={{}}
        memberIncomes={{ mem_2: 250000 }}
        actions={memberActions}
        open
        onClose={vi.fn()}
      />,
    );

    expect(screen.getByText('2.500,00 €/mes')).toBeVisible();
    expect(screen.queryByRole('checkbox')).toBeNull();
    expect(screen.queryByRole('combobox', { name: 'Modo de ingreso de Luis' })).toBeNull();
  });
});

