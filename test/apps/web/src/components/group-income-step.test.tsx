import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Group } from '@akari/domain';

const updateGroupMemberIncome = vi.hoisted(() => vi.fn());
const updateGroupMemberRecurrenceSelection = vi.hoisted(() => vi.fn());

const mockData = vi.hoisted(() => ({
  recurrences: [
    {
      id: 'rec_1',
      accountId: 'acc_1',
      type: 'income' as const,
      amountMinor: 200000,
      currency: 'EUR',
      concept: 'Nómina',
      category: 'Ingresos',
      frequency: 'monthly' as const,
      nextDate: '2026-12-01',
      createdAt: '2026-01-01T00:00:00.000Z',
    },
    {
      id: 'rec_2',
      accountId: 'acc_1',
      type: 'income' as const,
      amountMinor: 50000,
      currency: 'EUR',
      concept: 'Alquiler',
      category: 'Ingresos',
      frequency: 'monthly' as const,
      nextDate: '2026-12-01',
      createdAt: '2026-01-01T00:00:00.000Z',
    },
  ],
  accounts: [
    {
      id: 'acc_1',
      name: 'Cuenta diaria',
      type: 'personal' as const,
      currency: 'EUR',
      initialBalanceMinor: 0,
      includeInTotal: true,
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    },
  ],
}));

vi.mock('@web/hooks/data/recurrences', () => ({
  useRecurrences: () => mockData.recurrences,
}));

vi.mock('@web/hooks/data/accounts', () => ({
  useAccounts: () => mockData.accounts,
}));

vi.mock('@web/hooks/data/settings', () => ({
  useSettings: () => undefined,
}));

vi.mock('@web/components/providers', () => ({
  useData: () => ({ repositories: {} }),
}));

vi.mock('@akari/ui', async () => {
  const actual = await vi.importActual<typeof import('@akari/ui')>('@akari/ui');
  return { ...actual, useToast: () => ({ toast: vi.fn() }) };
});

vi.mock('@akari/domain', async () => {
  const actual = await vi.importActual<typeof import('@akari/domain')>('@akari/domain');
  return {
    ...actual,
    updateGroupMemberIncome,
    updateGroupMemberRecurrenceSelection,
  };
});

import { GroupIncomeStep } from '@web/components/group-income-step';

const accountGroup: Group = {
  id: 'grp_1',
  name: 'Piso',
  currency: 'EUR',
  members: [
    { id: 'mem_1', name: 'Ana', role: 'admin', isSelf: true, accountId: 'acc_1' },
    { id: 'mem_2', name: 'Luis', role: 'editor', monthlyIncomeMinor: 140000 },
  ],
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

const manualGroup: Group = {
  ...accountGroup,
  members: [
    { id: 'mem_1', name: 'Ana', role: 'admin', isSelf: true, monthlyIncomeMinor: 220000 },
    { id: 'mem_2', name: 'Luis', role: 'editor', accountId: 'acc_1' },
  ],
};

beforeEach(() => {
  updateGroupMemberIncome.mockReset().mockResolvedValue(undefined);
  updateGroupMemberRecurrenceSelection.mockReset().mockResolvedValue(undefined);
});

describe('GroupIncomeStep', () => {
  it('muestra los ingresos propios de la cuenta y guarda las casillas marcadas', async () => {
    const user = userEvent.setup();
    const onSaved = vi.fn();
    render(<GroupIncomeStep group={accountGroup} onSaved={onSaved} />);

    const ana = screen.getByRole('region', { name: 'Ingreso de Ana' });
    const salary = within(ana).getByRole('checkbox', { name: 'Nómina' });
    const rent = within(ana).getByRole('checkbox', { name: 'Alquiler' });
    expect(salary).toBeChecked();
    expect(rent).not.toBeChecked();
    expect(within(ana).getByText('2.000,00 €')).toBeVisible();

    const luis = screen.getByRole('region', { name: 'Ingreso de Luis' });
    expect(within(luis).queryByRole('checkbox')).toBeNull();
    expect(
      within(luis).getByText('Valor manual añadido por otra persona del grupo.'),
    ).toBeVisible();
    expect(within(luis).getByText('1.400,00 €')).toBeVisible();

    await user.click(rent);
    expect(within(ana).getByText('2.500,00 €')).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Guardar ingresos' }));

    await waitFor(() =>
      expect(updateGroupMemberRecurrenceSelection).toHaveBeenCalledWith(
        {},
        accountGroup.id,
        'mem_1',
        ['rec_1', 'rec_2'],
      ),
    );
    expect(updateGroupMemberIncome).not.toHaveBeenCalled();
    expect(onSaved).toHaveBeenCalled();
  });

  it('solo permite editar el valor manual propio y no el de otros miembros', async () => {
    const user = userEvent.setup();
    render(<GroupIncomeStep group={manualGroup} />);

    const ana = screen.getByRole('region', { name: 'Ingreso de Ana' });
    const input = within(ana).getByLabelText('Valor manual');
    expect(input).toHaveValue('2.200,00');
    await user.clear(input);
    await user.type(input, '2500');
    expect(within(ana).getByText('2.500,00 €')).toBeVisible();

    const luis = screen.getByRole('region', { name: 'Ingreso de Luis' });
    expect(within(luis).queryByRole('checkbox')).toBeNull();
    expect(within(luis).queryByLabelText('Valor manual')).toBeNull();
    expect(
      within(luis).getByText('Solo cada persona puede editar sus propios ingresos desde su cuenta de Akari.'),
    ).toBeVisible();

    await user.click(screen.getByRole('button', { name: 'Guardar ingresos' }));

    await waitFor(() =>
      expect(updateGroupMemberIncome).toHaveBeenCalledWith({}, manualGroup.id, 'mem_1', 250000),
    );
    expect(updateGroupMemberRecurrenceSelection).not.toHaveBeenCalled();
  });

  it('rechaza un valor manual inválido sin guardar', async () => {
    const user = userEvent.setup();
    render(<GroupIncomeStep group={manualGroup} />);

    const ana = screen.getByRole('region', { name: 'Ingreso de Ana' });
    const input = within(ana).getByLabelText('Valor manual');
    await user.clear(input);
    await user.type(input, 'abc');
    await user.click(screen.getByRole('button', { name: 'Guardar ingresos' }));

    expect(screen.getByRole('alert')).toHaveTextContent('Revisa el valor manual de Ana');
    expect(updateGroupMemberIncome).not.toHaveBeenCalled();
    expect(updateGroupMemberRecurrenceSelection).not.toHaveBeenCalled();
  });
});

