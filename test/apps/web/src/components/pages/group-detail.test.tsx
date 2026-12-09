import userEvent from '@testing-library/user-event';
import { render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { GroupExpense, GroupSummary, Transfer, Account } from '@akari/domain';

const state = vi.hoisted(() => ({
  summary: null as GroupSummary | null,
  accounts: [] as Account[],
  balances: {} as Record<string, { minor: number } | undefined>,
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), back: vi.fn() }),
}));

vi.mock('@web/components/providers', () => ({
  useData: () => ({ repositories: {} }),
}));

vi.mock('@web/hooks', () => ({
  useGroupSummary: () => state.summary,
  useAccounts: () => state.accounts,
  useOverview: () => ({ balancesByAccount: state.balances }),
  useContacts: () => [],
  useSettings: () => ({ shellMode: 'header' }),
}));

vi.mock('@akari/ui', async () => {
  const actual = await vi.importActual<typeof import('@akari/ui')>('@akari/ui');
  return { ...actual, useToast: () => ({ toast: vi.fn() }) };
});

import { GroupDetailScreen } from '@web/components/pages/group-detail';

const group = {
  id: 'grp_1',
  name: 'Piso compartido',
  currency: 'EUR',
  members: [
    { id: 'mem_1', name: 'Ana', role: 'admin' as const, monthlyIncomeMinor: 220000 },
    { id: 'mem_2', name: 'Luis', role: 'editor' as const, monthlyIncomeMinor: 140000 },
  ],
  settlementAccountId: null,
  createdAt: '2026-11-01T00:00:00.000Z',
  updatedAt: '2026-11-01T00:00:00.000Z',
};

const expense: GroupExpense = {
  id: 'exp_1',
  groupId: 'grp_1',
  payerMemberId: 'mem_1',
  amountMinor: 3000,
  currency: 'EUR',
  splitMode: 'equal',
  shares: [
    { memberId: 'mem_1', amountMinor: 1500 },
    { memberId: 'mem_2', amountMinor: 1500 },
  ],
  date: '2026-11-20',
  concept: 'Cena',
  createdAt: '2026-11-20T00:00:00.000Z',
};

const pending: GroupSummary = {
  group,
  expenses: [expense],
  transfers: [],
  settlement: [{ fromMemberId: 'mem_2', toMemberId: 'mem_1', amountMinor: 5000 }],
  pendingTotalMinor: 5000,
  memberNames: { mem_1: 'Ana', mem_2: 'Luis' },
  memberIncomes: { mem_1: 220000, mem_2: 140000 },
  memberAccountNames: {},
  status: 'pending',
  settlementAccountName: null,
};

const transfer: Transfer = {
  id: 'tr_1',
  groupId: 'grp_1',
  fromMemberId: 'mem_2',
  toMemberId: 'mem_1',
  amountMinor: 5000,
  currency: 'EUR',
  status: 'settled',
  settledAt: '2026-11-25T00:00:00.000Z',
  createdAt: '2026-11-25T00:00:00.000Z',
};

const settled: GroupSummary = {
  ...pending,
  transfers: [transfer],
  settlement: [],
  pendingTotalMinor: 0,
  status: 'settled',
};

function withMarta(settlement: GroupSummary['settlement']): GroupSummary {
  return {
    ...pending,
    group: {
      ...group,
      members: [...group.members, { id: 'mem_3', name: 'Marta', role: 'editor' }],
    },
    memberNames: { ...pending.memberNames, mem_3: 'Marta' },
    memberIncomes: { ...pending.memberIncomes, mem_3: 0 },
    settlement,
    pendingTotalMinor: settlement.reduce((sum, item) => sum + item.amountMinor, 0),
  };
}

describe('GroupDetailScreen', () => {
  beforeEach(() => {
    state.summary = pending;
    state.accounts = [];
    state.balances = {};
  });

  it('destaca la deuda, muestra la liquidación y abre el gasto en modal', async () => {
    const user = userEvent.setup();
    render(<GroupDetailScreen groupId="grp_1" />);

    expect(screen.getByText('Pendiente de liquidar')).toBeVisible();
    expect(screen.getAllByText(/50,00/).length).toBeGreaterThan(0);
    expect(
      screen.getByText(
        (_, element) => element?.tagName === 'P' && element.textContent === 'Luis paga a Ana',
      ),
    ).toBeVisible();
    expect(screen.getByText('Cena')).toBeVisible();
    expect(screen.getByText('Pagó Ana · 2 participantes')).toBeVisible();
    expect(screen.getByText('20 de noviembre de 2026')).toBeVisible();
    expect(screen.queryByText(/\(tú\)/)).toBeNull();
    expect(screen.getByRole('img', { name: 'Luis' })).toBeVisible();
    expect(screen.getByRole('tab', { name: 'Resumen' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.queryByRole('heading', { name: 'Miembros' })).toBeNull();
    expect(screen.queryByText('Cuenta de destino')).toBeNull();

    await user.click(screen.getByRole('tab', { name: 'Miembros' }));
    expect(screen.getByRole('heading', { name: 'Miembros' })).toBeVisible();
    expect(screen.getByRole('img', { name: 'Ana' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Gestionar' })).toBeVisible();
    expect(screen.queryByRole('combobox', { name: 'Cuenta de Ana' })).toBeNull();

    await user.click(screen.getByRole('button', { name: 'Gestionar' }));
    const membersDialog = await screen.findByRole('dialog', { name: 'Miembros y roles' });
    expect(within(membersDialog).getByRole('combobox', { name: 'Cuenta de Ana' })).toBeVisible();
    expect(within(membersDialog).getByLabelText('Ingreso mensual de Ana')).toHaveValue('2.200,00');
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog', { name: 'Miembros y roles' })).toBeNull();

    expect(screen.getByRole('button', { name: 'Registrar gasto' })).toBeVisible();
    expect(screen.queryByLabelText(/^Concepto/)).toBeNull();

    await user.click(screen.getByRole('button', { name: 'Registrar gasto' }));
    const dialog = await screen.findByRole('dialog', { name: 'Nuevo gasto grupal' });
    expect(within(dialog).getByLabelText(/^Concepto/)).toBeVisible();
    expect(within(dialog).getByLabelText(/^Importe/)).toBeVisible();
    expect(within(dialog).getByRole('button', { name: 'Guardar y repartir' })).toBeVisible();
  });

  it('muestra la actividad y abre el alta de miembros desde el rail', async () => {
    const user = userEvent.setup();
    render(<GroupDetailScreen groupId="grp_1" />);

    expect(screen.getByText('Total gastado')).toBeVisible();
    expect(screen.getByText('Media por gasto')).toBeVisible();
    expect(screen.getByRole('button', { name: 'Gestionar miembros' })).toBeVisible();

    await user.click(screen.getByRole('button', { name: 'Añadir miembro' }));
    expect(await screen.findByRole('dialog', { name: 'Miembros y roles' })).toBeVisible();
  });

  it('abre el selector de cuenta con el saldo de cada cuenta', async () => {
    const user = userEvent.setup();
    state.accounts = [
      {
        id: 'acc_1',
        name: 'Cuenta diaria',
        type: 'personal',
        currency: 'EUR',
        initialBalanceMinor: 463801,
        includeInTotal: true,
        createdAt: '2026-11-01T00:00:00.000Z',
        updatedAt: '2026-11-01T00:00:00.000Z',
      },
    ];
    state.balances = { acc_1: { minor: 463801 } };

    render(<GroupDetailScreen groupId="grp_1" />);
    await user.click(screen.getByRole('tab', { name: 'Miembros' }));
    await user.click(screen.getByRole('button', { name: 'Gestionar' }));
    const dialog = await screen.findByRole('dialog', { name: 'Miembros y roles' });
    await user.click(within(dialog).getByRole('combobox', { name: 'Cuenta de Ana' }));

    expect(screen.getByRole('option', { name: /Cuenta diaria/ })).toBeVisible();
    expect(screen.getByText(/4\.638,01/)).toBeVisible();
  });

  it('abre el detalle editable al pulsar un gasto del grupo', async () => {
    const user = userEvent.setup();
    render(<GroupDetailScreen groupId="grp_1" />);

    await user.click(screen.getByRole('button', { name: 'Ver detalle de Cena' }));

    const dialog = await screen.findByRole('dialog', { name: 'Editar gasto' });
    expect(within(dialog).getByLabelText(/^Concepto/)).toHaveValue('Cena');
    expect(within(dialog).getByLabelText(/^Importe/)).toHaveValue('30,00');
  });

  it('marca el grupo como saldado sin ocultar el historial', () => {
    state.summary = settled;
    render(<GroupDetailScreen groupId="grp_1" />);

    expect(screen.getByText('Saldado')).toBeVisible();
    expect(screen.getByText('Todo saldado')).toBeVisible();
    expect(screen.getByText('Historial de transferencias')).toBeVisible();
    expect(screen.getByText('Cena')).toBeVisible();
  });

  it('muestra lo que debes y antepone tus transferencias', () => {
    state.summary = withMarta([
      { fromMemberId: 'mem_2', toMemberId: 'mem_1', amountMinor: 3000 },
      { fromMemberId: 'mem_3', toMemberId: 'mem_1', amountMinor: 5000 },
    ]);
    render(<GroupDetailScreen groupId="grp_1" />);

    expect(screen.getAllByText('Debes').length).toBeGreaterThan(0);
    expect(screen.getAllByText(/50,00/).length).toBeGreaterThan(0);
    expect(
      screen.getByText(
        (_, element) => element?.tagName === 'P' && element.textContent === 'Tú pagas a Ana',
      ),
    ).toBeVisible();
    expect(
      screen.getByText(
        (_, element) => element?.tagName === 'P' && element.textContent === 'Luis paga a Ana',
      ),
    ).toBeVisible();
  });

  it('cambia entre resumen, gastos y miembros', async () => {
    const user = userEvent.setup();
    state.summary = withMarta([{ fromMemberId: 'mem_1', toMemberId: 'mem_3', amountMinor: 2500 }]);
    render(<GroupDetailScreen groupId="grp_1" />);

    expect(screen.getByRole('heading', { name: 'Liquidación' })).toBeVisible();
    expect(screen.getByRole('heading', { name: 'Últimos gastos' })).toBeVisible();

    await user.click(screen.getByRole('tab', { name: 'Gastos' }));
    expect(screen.getByRole('heading', { name: 'Gastos del grupo' })).toBeVisible();
    expect(screen.queryByRole('heading', { name: 'Liquidación' })).toBeNull();

    await user.click(screen.getByRole('tab', { name: 'Miembros' }));
    expect(screen.getByRole('heading', { name: 'Miembros' })).toBeVisible();
    expect(screen.getByText('Tú', { exact: true })).toBeVisible();

    await user.click(screen.getByRole('tab', { name: 'Resumen' }));
    expect(screen.getByRole('heading', { name: 'Liquidación' })).toBeVisible();
  });

  it('reconoce el perfil por la marca aunque el nombre no coincida', () => {
    state.summary = {
      ...pending,
      group: {
        ...group,
        members: [
          ...group.members,
          { id: 'mem_3', name: 'Adriana', role: 'editor', isSelf: true },
        ],
      },
      memberNames: { ...pending.memberNames, mem_3: 'Adriana' },
      memberIncomes: { ...pending.memberIncomes, mem_3: 0 },
      settlement: [{ fromMemberId: 'mem_3', toMemberId: 'mem_1', amountMinor: 5000 }],
      pendingTotalMinor: 5000,
    };
    render(<GroupDetailScreen groupId="grp_1" />);

    expect(screen.getAllByText('Debes').length).toBeGreaterThan(0);
    expect(
      screen.getByText(
        (_, element) => element?.tagName === 'P' && element.textContent === 'Tú pagas a Ana',
      ),
    ).toBeVisible();
  });

  it('muestra lo que te deben cuando la liquidación va a tu favor', () => {
    state.summary = withMarta([{ fromMemberId: 'mem_1', toMemberId: 'mem_3', amountMinor: 2500 }]);
    render(<GroupDetailScreen groupId="grp_1" />);

    expect(screen.getAllByText('Te deben').length).toBeGreaterThan(0);
    expect(screen.getAllByText(/25,00/).length).toBeGreaterThan(0);
    expect(
      screen.getByText(
        (_, element) => element?.tagName === 'P' && element.textContent === 'Ana te paga',
      ),
    ).toBeVisible();
  });
});
