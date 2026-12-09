import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { Group } from '@akari/domain';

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

describe('GroupMembersDialog', () => {
  it('marca tu perfil y añade un contacto guardado', async () => {
    const user = userEvent.setup();
    const actions = {
      changeRole: vi.fn(),
      changeMemberAccount: vi.fn(),
      addMember: vi.fn().mockResolvedValue(undefined),
    };
    render(
      <GroupMembersDialog
        group={group}
        accounts={[]}
        balances={{}}
        memberIncomes={{}}
        actions={actions}
        open
        onClose={vi.fn()}
      />,
    );

    expect(screen.getByText('Tú', { exact: true })).toBeVisible();

    await user.click(screen.getByRole('combobox', { name: 'Añadir desde contactos' }));
    await user.click(screen.getByRole('option', { name: 'Eva' }));

    expect(actions.addMember).toHaveBeenCalledWith('Eva');
  });
});

describe('GroupMembersDialog · foco en el alta', () => {
  it('enfoca el alta desde contactos al abrir con focusAdd', () => {
    render(
      <GroupMembersDialog
        group={group}
        accounts={[]}
        balances={{}}
        memberIncomes={{}}
        actions={{
          changeRole: vi.fn(),
          changeMemberAccount: vi.fn(),
          addMember: vi.fn().mockResolvedValue(undefined),
        }}
        open
        onClose={vi.fn()}
        focusAdd
      />,
    );

    expect(screen.getByRole('combobox', { name: 'Añadir desde contactos' })).toHaveFocus();
  });
});
