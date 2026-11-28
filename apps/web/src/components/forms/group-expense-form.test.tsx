import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Group, GroupExpense } from '@akari/domain';

vi.mock('../providers', () => ({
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
import { GroupExpenseForm } from './group-expense-form';

const add = vi.mocked(addGroupExpense);

const group: Group = {
  id: 'grp_1',
  name: 'Piso compartido',
  currency: 'EUR',
  members: [
    { id: 'mem_1', name: 'Ana', role: 'admin' },
    { id: 'mem_2', name: 'Luis', role: 'editor' },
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
      within(screen.getByRole('group', { name: 'Reparto' })).getByRole('button', {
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

  it('sin divisa extranjera muestra el total y la parte por persona', async () => {
    const user = userEvent.setup();
    render(<GroupExpenseForm group={group} accounts={[]} />);

    await user.type(screen.getByLabelText(/^Importe/), '30');

    expect(screen.getByText('Total a repartir')).toBeVisible();
    expect(screen.getByText(/cada una/)).toBeVisible();
  });
});
