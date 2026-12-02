import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const state = vi.hoisted(() => ({
  categories: [
    { id: 'cat-food', name: 'Alimentación', color: 'amber' },
    { id: 'cat-leisure', name: 'Ocio', color: 'plum' },
  ] as Array<{ id: string; name: string; color: string }>,
  movements: [{ category: 'Alimentación' }] as Array<{ category: string }>,
  budgets: [{ id: 'budget-1', category: 'Alimentación', currency: 'EUR' }] as Array<{
    id: string;
    category: string;
    currency: string;
  }>,
  createCategory: vi.fn(),
  updateCategoryColor: vi.fn(),
  deleteCategory: vi.fn(),
  toast: vi.fn(),
}));

vi.mock('@web/components/hooks', () => ({
  useCategories: () => state.categories,
  useMovements: () => state.movements,
  useCategoryBudgets: () => ({ budgets: state.budgets, statuses: [], accounts: [] }),
}));

vi.mock('@web/components/providers', () => ({
  useData: () => ({ repositories: { id: 'repos' } }),
}));

vi.mock('@akari/domain', async () => {
  const actual = await vi.importActual<typeof import('@akari/domain')>('@akari/domain');
  return {
    ...actual,
    createCategory: (...args: unknown[]) => state.createCategory(...args),
    updateCategoryColor: (...args: unknown[]) => state.updateCategoryColor(...args),
    deleteCategory: (...args: unknown[]) => state.deleteCategory(...args),
  };
});

vi.mock('@akari/ui', async () => {
  const actual = await vi.importActual<typeof import('@akari/ui')>('@akari/ui');
  return { ...actual, useToast: () => ({ toast: state.toast }) };
});

import { CategorySettingsDialog } from '@web/components/category-settings-dialog';

beforeEach(() => {
  vi.clearAllMocks();
  state.createCategory.mockResolvedValue({ id: 'cat-pets', name: 'Mascotas', color: 'olive' });
  state.updateCategoryColor.mockResolvedValue({});
  state.deleteCategory.mockResolvedValue(undefined);
});

describe('modal de categorías', () => {
  it('muestra una sola paleta y un solo borrado para la categoría elegida', () => {
    render(<CategorySettingsDialog open onClose={vi.fn()} />);
    expect(screen.getByRole('button', { name: 'Alimentación' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(screen.getByText('1 movimiento · 1 límite')).toBeInTheDocument();
    expect(screen.getAllByRole('group')).toHaveLength(1);
    expect(screen.getAllByRole('button', { name: /^Eliminar / })).toHaveLength(1);
  });

  it('cambia el color de la categoría elegida', async () => {
    render(<CategorySettingsDialog open onClose={vi.fn()} />);
    const palette = screen.getByRole('group', { name: 'Color de Alimentación' });
    fireEvent.click(within(palette).getByRole('button', { name: 'Color Rosa' }));
    await waitFor(() =>
      expect(state.updateCategoryColor).toHaveBeenCalledWith({ id: 'repos' }, 'cat-food', 'rose'),
    );
  });

  it('crea una categoría con nombre y color', async () => {
    render(<CategorySettingsDialog open onClose={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: /Nueva categoría/ }));
    fireEvent.change(screen.getByLabelText('Nombre'), { target: { value: 'Mascotas' } });
    const palette = screen.getByRole('group', { name: 'Color de la nueva categoría' });
    fireEvent.click(within(palette).getByRole('button', { name: 'Color Oliva' }));
    fireEvent.click(screen.getByRole('button', { name: 'Añadir' }));
    await waitFor(() => expect(state.createCategory).toHaveBeenCalled());
    expect(state.createCategory.mock.calls[0]?.[1]).toMatchObject({
      name: 'Mascotas',
      color: 'olive',
    });
  });

  it('obliga a reasignar antes de borrar una categoría en uso', async () => {
    render(<CategorySettingsDialog open onClose={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: 'Eliminar Alimentación' }));
    const confirm = screen.getByRole('button', { name: 'Mover y eliminar' });
    expect(confirm).toBeDisabled();
    fireEvent.click(screen.getByRole('combobox', { name: 'Mover a' }));
    fireEvent.click(screen.getByRole('option', { name: 'Ocio' }));
    fireEvent.click(screen.getByRole('button', { name: 'Mover y eliminar' }));
    await waitFor(() =>
      expect(state.deleteCategory).toHaveBeenCalledWith({ id: 'repos' }, 'cat-food', 'cat-leisure'),
    );
  });

  it('borra directamente una categoría sin datos', async () => {
    render(<CategorySettingsDialog open onClose={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: 'Ocio' }));
    fireEvent.click(screen.getByRole('button', { name: 'Eliminar Ocio' }));
    fireEvent.click(screen.getByRole('button', { name: 'Eliminar' }));
    await waitFor(() =>
      expect(state.deleteCategory).toHaveBeenCalledWith({ id: 'repos' }, 'cat-leisure', undefined),
    );
  });
});
