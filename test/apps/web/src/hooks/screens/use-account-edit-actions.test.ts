import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const deleteAccount = vi.hoisted(() => vi.fn());
const push = vi.hoisted(() => vi.fn());
const toast = vi.hoisted(() => vi.fn());

vi.mock('next/navigation', () => ({ useRouter: () => ({ push }) }));

vi.mock('@web/components/providers', () => ({
  useData: () => ({ repositories: { name: 'repositories' } }),
}));

vi.mock('@akari/domain', async () => {
  const actual = await vi.importActual<typeof import('@akari/domain')>('@akari/domain');
  return { ...actual, deleteAccount };
});

vi.mock('@akari/ui', async () => {
  const actual = await vi.importActual<typeof import('@akari/ui')>('@akari/ui');
  return { ...actual, useToast: () => ({ toast }) };
});

import { useAccountEditActions } from '@web/hooks/screens/use-account-edit-actions';

beforeEach(() => {
  for (const fn of [deleteAccount, push, toast]) fn.mockReset();
  deleteAccount.mockResolvedValue(undefined);
});

describe('useAccountEditActions', () => {
  it('abre la edición y pasa a la confirmación de borrado', () => {
    const { result } = renderHook(() => useAccountEditActions({ accountId: 'acc-1' }));

    act(() => result.current.setEditing(true));
    expect(result.current.editing).toBe(true);

    act(() => result.current.openDelete());
    expect(result.current.editing).toBe(false);
    expect(result.current.confirmDelete).toBe(true);
  });

  it('elimina la cuenta, avisa y vuelve al resumen', async () => {
    const { result } = renderHook(() => useAccountEditActions({ accountId: 'acc-1' }));

    act(() => result.current.openDelete());
    await act(() => result.current.remove());

    expect(deleteAccount).toHaveBeenCalledWith({ name: 'repositories' }, 'acc-1');
    expect(toast).toHaveBeenCalledWith({ title: 'Cuenta eliminada', tone: 'success' });
    expect(push).toHaveBeenCalledWith('/');
    expect(result.current.busy).toBe(true);
  });

  it('informa del error al eliminar y cierra la confirmación', async () => {
    deleteAccount.mockRejectedValue(new Error('Cuenta en uso'));
    const { result } = renderHook(() => useAccountEditActions({ accountId: 'acc-1' }));

    act(() => result.current.openDelete());
    await act(() => result.current.remove());

    expect(toast).toHaveBeenCalledWith({
      title: 'No se ha podido eliminar',
      description: 'Cuenta en uso',
      tone: 'error',
    });
    expect(push).not.toHaveBeenCalled();
    expect(result.current.busy).toBe(false);
    expect(result.current.confirmDelete).toBe(false);
  });
});
