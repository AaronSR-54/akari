import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Group, GroupExpense } from '@akari/domain';

vi.mock('@web/components/providers', () => ({
  useData: () => ({ repositories: {} }),
}));

vi.mock('@akari/ui', async () => {
  const actual = await vi.importActual<typeof import('@akari/ui')>('@akari/ui');
  return { ...actual, useToast: () => ({ toast: vi.fn() }) };
});

vi.mock('@akari/domain', async () => {
  const actual = await vi.importActual<typeof import('@akari/domain')>('@akari/domain');
  return { ...actual, addGroupExpense: vi.fn() };
});

import { addGroupExpense } from '@akari/domain';
import { GroupExpenseForm } from '@web/components/forms/group-expense-form';

const add = vi.mocked(addGroupExpense);

const group: Group = {
  id: 'grp_1',
  name: 'Piso compartido',
  currency: 'EUR',
  members: [
    { id: 'mem_1', name: 'Ana', role: 'admin', monthlyIncomeMinor: 220000 },
    { id: 'mem_2', name: 'Luis', role: 'editor', monthlyIncomeMinor: 140000 },
  ],
  settlementAccountId: null,
  createdAt: '2026-11-01T00:00:00.000Z',
  updatedAt: '2026-11-01T00:00:00.000Z',
};

describe('GroupExpenseForm', () => {
  beforeEach(() => {
    add.mockReset().mockResolvedValue({ id: 'exp_1' } as GroupExpense);
  });

  it('avisa cuando el reparto porcentual no suma 100 y no guarda', async () => {
    const user = userEvent.setup();
    render(<GroupExpenseForm group={group} accounts={[]} />);

    await user.type(screen.getByLabelText(/^Concepto/), 'Cena');
    await user.type(screen.getByLabelText(/^Importe/), '30');
    await user.click(
      within(screen.getByRole('tablist', { name: 'Reparto' })).getByRole('tab', {
        name: 'Porcentaje',
      }),
    );

    const percentages = screen.getAllByLabelText(/Porcentaje de /);
    await user.clear(percentages[0]!);
    await user.type(percentages[0]!, '80');
    await user.clear(percentages[1]!);
    await user.type(percentages[1]!, '80');

    await user.click(screen.getByRole('button', { name: 'Guardar y repartir' }));

    expect(await screen.findByText(/Los porcentajes deben sumar 100/)).toBeVisible();
    expect(add).not.toHaveBeenCalled();
  });

  it('convierte la divisa en el resumen y guarda el importe original', async () => {
    const user = userEvent.setup();
    const onSaved = vi.fn();
    render(<GroupExpenseForm group={group} accounts={[]} onSaved={onSaved} />);

    await user.type(screen.getByLabelText(/^Concepto/), 'Hotel');
    await user.type(screen.getByLabelText(/^Importe/), '100');
    await user.click(screen.getByRole('combobox', { name: 'Divisa del gasto' }));
    await user.click(screen.getByRole('option', { name: 'Dólar (USD)' }));

    expect(screen.getByText('Se guardará en')).toBeVisible();
    expect(screen.getByText('Piso compartido')).toBeVisible();

    await user.type(screen.getByLabelText(/Tipo de cambio USD → EUR/), '0,9');
    expect(screen.getByText(/90,00/)).toBeVisible();

    await user.click(screen.getByRole('button', { name: 'Guardar y repartir' }));

    await waitFor(() => expect(add).toHaveBeenCalled());
    expect(add).toHaveBeenCalledWith(
      {},
      expect.objectContaining({
        amountMinor: 9000,
        originalAmountMinor: 10000,
        originalCurrency: 'USD',
        exchangeRate: 0.9,
      }),
    );
    expect(onSaved).toHaveBeenCalled();
  });

  it('reparte según el ingreso mensual de cada miembro', async () => {
    const user = userEvent.setup();
    render(
      <GroupExpenseForm
        group={group}
        accounts={[]}
        memberIncomes={{ mem_1: 220000, mem_2: 140000 }}
      />,
    );

    await user.type(screen.getByLabelText(/^Concepto/), 'Cena');
    await user.type(screen.getByLabelText(/^Importe/), '54');
    await user.click(
      within(screen.getByRole('tablist', { name: 'Reparto' })).getByRole('tab', {
        name: 'Según ingresos',
      }),
    );

    expect(screen.getByText(/33,00/)).toBeVisible();
    expect(screen.getByText(/21,00/)).toBeVisible();
    expect(screen.getByText(/2.200,00/)).toBeVisible();

    await user.click(screen.getByRole('button', { name: 'Guardar y repartir' }));

    await waitFor(() => expect(add).toHaveBeenCalled());
    expect(add).toHaveBeenCalledWith(
      {},
      expect.objectContaining({
        splitMode: 'income',
        amountMinor: 5400,
        shares: [
          { memberId: 'mem_1', amountMinor: 3300 },
          { memberId: 'mem_2', amountMinor: 2100 },
        ],
      }),
    );
  });

  it('avisa si nadie tiene ingreso declarado', async () => {
    const user = userEvent.setup();
    render(
      <GroupExpenseForm
        group={{
          ...group,
          members: group.members.map((member) => ({ ...member, monthlyIncomeMinor: undefined })),
        }}
        accounts={[]}
      />,
    );

    await user.type(screen.getByLabelText(/^Concepto/), 'Cena');
    await user.type(screen.getByLabelText(/^Importe/), '30');
    await user.click(
      within(screen.getByRole('tablist', { name: 'Reparto' })).getByRole('tab', {
        name: 'Según ingresos',
      }),
    );

    expect(screen.getAllByText(/Indica el ingreso mensual/).length).toBeGreaterThan(0);
    await user.click(screen.getByRole('button', { name: 'Guardar y repartir' }));
    expect(add).not.toHaveBeenCalled();
  });

  it('sin divisa extranjera muestra el total y la parte por persona', async () => {
    const user = userEvent.setup();
    render(<GroupExpenseForm group={group} accounts={[]} />);

    await user.type(screen.getByLabelText(/^Importe/), '30');

    expect(screen.getByText('Total a repartir')).toBeVisible();
    expect(screen.getByText(/cada una/)).toBeVisible();
  });
});
