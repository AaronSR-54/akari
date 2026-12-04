import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { CategoryBudget } from '@akari/domain';

const store = vi.hoisted(() => new Map<string, CategoryBudget>());

vi.mock('@web/components/providers', () => ({
  useData: () => ({
    repositories: {
      categoryBudgets: {
        list: async () => [...store.values()],
        get: async (id: string) => store.get(id),
        put: async (budget: CategoryBudget) => void store.set(budget.id, budget),
        delete: async (id: string) => void store.delete(id),
      },
    },
  }),
}));
vi.mock('@akari/ui', async () => {
  const actual = await vi.importActual<typeof import('@akari/ui')>('@akari/ui');
  return { ...actual, useToast: () => ({ toast: vi.fn() }) };
});

import { CategoryBudgetDialog } from '@web/components/category-budget-dialog';

const existing: CategoryBudget = {
  id: 'budget-1',
  category: 'Alimentación',
  amountMinor: 40000,
  currency: 'EUR',
  period: 'monthly',
  createdAt: '2026-11-01T00:00:00.000Z',
  updatedAt: '2026-11-01T00:00:00.000Z',
};

beforeEach(() => {
  store.clear();
});

describe('modal de límite', () => {
  it('crea un límite con importe y periodo', async () => {
    const onClose = vi.fn();
    render(
      <CategoryBudgetDialog open onClose={onClose} defaultCurrency="EUR" currencies={['EUR']} />,
    );
    fireEvent.change(screen.getByLabelText(/Importe del límite/), { target: { value: '400' } });
    fireEvent.click(screen.getByRole('button', { name: 'Crear límite' }));
    await waitFor(() => expect(store.size).toBe(1));
    expect([...store.values()][0]).toMatchObject({
      category: 'Alimentación',
      amountMinor: 40000,
      currency: 'EUR',
      period: 'monthly',
    });
    expect(onClose).toHaveBeenCalled();
  });

  it('valida el importe antes de guardar', async () => {
    render(<CategoryBudgetDialog open onClose={vi.fn()} defaultCurrency="EUR" currencies={['EUR']} />);
    fireEvent.click(screen.getByRole('button', { name: 'Crear límite' }));
    expect(await screen.findByText('Introduce un importe mayor que cero')).toBeInTheDocument();
    expect(store.size).toBe(0);
  });

  it('avisa del límite duplicado', async () => {
    store.set(existing.id, existing);
    render(<CategoryBudgetDialog open onClose={vi.fn()} defaultCurrency="EUR" currencies={['EUR']} />);
    fireEvent.change(screen.getByLabelText(/Importe del límite/), { target: { value: '300' } });
    fireEvent.click(screen.getByRole('button', { name: 'Crear límite' }));
    expect(await screen.findByText(/Ya existe un límite/)).toBeInTheDocument();
    expect(store.size).toBe(1);
  });

  it('edita un límite existente', async () => {
    store.set(existing.id, existing);
    render(
      <CategoryBudgetDialog
        open
        onClose={vi.fn()}
        budget={existing}
        defaultCurrency="EUR"
        currencies={['EUR']}
      />,
    );
    fireEvent.change(screen.getByLabelText(/Importe del límite/), { target: { value: '500' } });
    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }));
    await waitFor(() => expect(store.get('budget-1')?.amountMinor).toBe(50000));
  });

  it('pide confirmación antes de borrar', async () => {
    store.set(existing.id, existing);
    const onClose = vi.fn();
    render(
      <CategoryBudgetDialog
        open
        onClose={onClose}
        budget={existing}
        defaultCurrency="EUR"
        currencies={['EUR']}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Eliminar' }));
    expect(screen.getByRole('alert')).toHaveTextContent('¿Eliminar el límite de Alimentación?');
    expect(store.size).toBe(1);
    fireEvent.click(screen.getByRole('button', { name: 'Eliminar límite' }));
    await waitFor(() => expect(store.size).toBe(0));
    expect(onClose).toHaveBeenCalled();
  });
});
