import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Category } from '@akari/domain';

const createCategory = vi.hoisted(() => vi.fn());
const deleteCategory = vi.hoisted(() => vi.fn());
const updateCategoryColor = vi.hoisted(() => vi.fn());
const toast = vi.hoisted(() => vi.fn());
const onClose = vi.hoisted(() => vi.fn());

const categories: Category[] = vi.hoisted(() => [
  { id: 'cat-food', name: 'Alimentación', color: 'amber', createdAt: '', updatedAt: '' },
  { id: 'cat-other', name: 'Otros', color: 'sand', createdAt: '', updatedAt: '' },
]);

vi.mock('@web/components/providers', () => ({
  useData: () => ({ repositories: {} }),
}));

vi.mock('@web/hooks', () => ({
  useCategories: () => categories,
  useMovements: () => [
    { id: 'm1', category: 'Alimentación', amountMinor: 1000, currency: 'EUR', type: 'expense' },
  ],
  useCategoryBudgets: () => ({ budgets: [], statuses: [] }),
}));

vi.mock('@akari/domain', async () => {
  const actual = await vi.importActual<typeof import('@akari/domain')>('@akari/domain');
  return { ...actual, createCategory, deleteCategory, updateCategoryColor };
});

vi.mock('@akari/ui', async () => {
  const actual = await vi.importActual<typeof import('@akari/ui')>('@akari/ui');
  return { ...actual, useToast: () => ({ toast }) };
});

import { useCategorySettings } from '@web/hooks/screens/use-category-settings';

beforeEach(() => {
  for (const fn of [createCategory, deleteCategory, updateCategoryColor, toast, onClose]) {
    fn.mockReset();
  }
  createCategory.mockImplementation(async (_repos: unknown, input: { name: string; color: string }) => ({
    ...categories[0],
    id: 'cat-new',
    name: input.name,
    color: input.color,
  }));
});

describe('estado del diálogo de categorías', () => {
  it('crea una categoría y la deja seleccionada', async () => {
    const { result } = renderHook(() => useCategorySettings({ onClose }));

    act(() => result.current.startCreate());
    act(() => result.current.setName('Mascotas'));
    await act(() => result.current.add({ preventDefault: vi.fn() } as never));

    expect(createCategory).toHaveBeenCalledWith(expect.anything(), {
      name: 'Mascotas',
      color: 'amber',
    });
    expect(toast).toHaveBeenCalledWith({ title: 'Categoría Mascotas creada', tone: 'success' });
    expect(result.current.creating).toBe(false);
  });

  it('valida el nombre vacío y calcula el uso', async () => {
    const { result } = renderHook(() => useCategorySettings({ onClose }));

    act(() => result.current.startCreate());
    await act(() => result.current.add({ preventDefault: vi.fn() } as never));
    expect(result.current.error).toBe('Escribe un nombre para la categoría');
    expect(createCategory).not.toHaveBeenCalled();

    expect(result.current.selected?.name).toBe('Alimentación');
    expect(result.current.usage).toEqual({ movements: 1, budgets: 0 });
    expect(result.current.inUse).toBe(true);
  });

  it('cambia color, elimina y cierra limpiando el estado', async () => {
    const { result } = renderHook(() => useCategorySettings({ onClose }));

    await act(() => result.current.recolor(categories[0]!, 'sand'));
    expect(updateCategoryColor).toHaveBeenCalledWith(expect.anything(), 'cat-food', 'sand');

    await act(() => result.current.remove(categories[1]!));
    expect(deleteCategory).toHaveBeenCalledWith(expect.anything(), 'cat-other', undefined);

    act(() => {
      result.current.startCreate();
      result.current.close();
    });
    expect(onClose).toHaveBeenCalled();
    expect(result.current.creating).toBe(false);
    expect(result.current.name).toBe('');
  });
});
