import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Movement } from '@akari/domain';

const deleteMovement = vi.hoisted(() => vi.fn());
const push = vi.hoisted(() => vi.fn());
const toast = vi.hoisted(() => vi.fn());
const putMovement = vi.hoisted(() => vi.fn());

vi.mock('next/navigation', () => ({ useRouter: () => ({ push }) }));

vi.mock('@web/components/providers', () => ({
  useData: () => ({
    repositories: {
      movements: { put: putMovement },
    },
  }),
}));

vi.mock('@akari/domain', async () => {
  const actual = await vi.importActual<typeof import('@akari/domain')>('@akari/domain');
  return { ...actual, deleteMovement };
});

vi.mock('@akari/ui', async () => {
  const actual = await vi.importActual<typeof import('@akari/ui')>('@akari/ui');
  return { ...actual, useToast: () => ({ toast }) };
});

import { useMovementDetailActions } from '@web/hooks/screens/use-movement-detail-actions';

const movement: Movement = {
  id: 'mov-1',
  accountId: 'acc-1',
  type: 'expense',
  amountMinor: 1200,
  currency: 'EUR',
  date: '2026-11-05',
  concept: 'Café',
  category: 'Ocio',
  createdAt: '2026-11-05T00:00:00.000Z',
};

beforeEach(() => {
  deleteMovement.mockReset();
  deleteMovement.mockResolvedValue(undefined);
  push.mockReset();
  toast.mockReset();
  putMovement.mockReset();
  putMovement.mockResolvedValue(undefined);
});

describe('acciones del detalle de movimiento', () => {
  it('elimina, navega y ofrece deshacer', async () => {
    const { result } = renderHook(() => useMovementDetailActions(movement));

    await act(() => result.current.remove());

    expect(deleteMovement).toHaveBeenCalledWith(expect.anything(), movement.id);
    expect(push).toHaveBeenCalledWith('/movimientos');
    expect(toast).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'Movimiento eliminado', tone: 'success' }),
    );

    const undo = toast.mock.calls[0]?.[0]?.onAction as (() => void) | undefined;
    undo?.();
    expect(putMovement).toHaveBeenCalledWith(movement);
  });

  it('informa del error y no navega', async () => {
    deleteMovement.mockRejectedValue(new Error('Sin conexión'));
    const { result } = renderHook(() => useMovementDetailActions(movement));

    await act(() => result.current.remove());

    expect(push).not.toHaveBeenCalled();
    expect(toast).toHaveBeenCalledWith({
      title: 'No se ha podido eliminar',
      description: 'Sin conexión',
      tone: 'error',
    });
    expect(result.current.busy).toBe(false);
    expect(result.current.confirmDelete).toBe(false);
  });

  it('no hace nada si el movimiento aún no existe', async () => {
    const { result } = renderHook(() => useMovementDetailActions(undefined));
    await act(() => result.current.remove());
    expect(deleteMovement).not.toHaveBeenCalled();
  });
});
