import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { FormEvent } from 'react';
import type { Account, Movement } from '@akari/domain';

const recordMovement = vi.hoisted(() => vi.fn());
const updateMovement = vi.hoisted(() => vi.fn());
const toast = vi.hoisted(() => vi.fn());

vi.mock('@web/components/providers', () => ({
  useData: () => ({ repositories: { name: 'repositories' } }),
}));

vi.mock('@web/hooks/data/categories', () => ({
  useCategories: () => [],
}));

vi.mock('@akari/domain', async () => {
  const actual = await vi.importActual<typeof import('@akari/domain')>('@akari/domain');
  return { ...actual, recordMovement, updateMovement };
});

vi.mock('@akari/ui', async () => {
  const actual = await vi.importActual<typeof import('@akari/ui')>('@akari/ui');
  return { ...actual, useToast: () => ({ toast }) };
});

import { useMovementForm } from '@web/hooks/forms/use-movement-form';

const repositories = { name: 'repositories' };

const account: Account = {
  id: 'acc-1',
  name: 'Cuenta diaria',
  type: 'joint',
  currency: 'EUR',
  initialBalanceMinor: 100000,
  bankId: 'other',
  includeInTotal: true,
  members: [
    { id: 'm-1', name: 'Ana', role: 'admin' },
    { id: 'm-2', name: 'Luis', role: 'editor' },
  ],
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

const movement: Movement = {
  id: 'mov-1',
  accountId: 'acc-1',
  type: 'expense',
  amountMinor: 1234,
  currency: 'EUR',
  date: '2026-11-05',
  concept: 'Café',
  category: 'Ocio',
  note: 'Con Ana',
  memberId: 'm-2',
  createdAt: '2026-11-05T00:00:00.000Z',
};

const event = { preventDefault: vi.fn() } as unknown as FormEvent<HTMLFormElement>;

beforeEach(() => {
  for (const fn of [recordMovement, updateMovement, toast]) fn.mockReset();
  recordMovement.mockResolvedValue(undefined);
  updateMovement.mockResolvedValue(undefined);
});

describe('useMovementForm', () => {
  it('parte del movimiento existente y su miembro', () => {
    const { result } = renderHook(() =>
      useMovementForm({ accounts: [account], movement }),
    );

    expect(result.current.type).toBe('expense');
    expect(result.current.accountId).toBe('acc-1');
    expect(result.current.memberId).toBe('m-2');
    expect(result.current.amount).toBe('12,34');
    expect(result.current.concept).toBe('Café');
    expect(result.current.category).toBe('Ocio');
    expect(result.current.note).toBe('Con Ana');
    expect(result.current.currency).toBe('EUR');
  });

  it('elige el miembro actual o el primero al cambiar de cuenta', () => {
    const other: Account = {
      ...account,
      id: 'acc-2',
      members: [{ id: 'm-3', name: 'Marta', role: 'admin' }],
    };
    const { result } = renderHook(() =>
      useMovementForm({ accounts: [account, other], defaultAccountId: 'acc-1' }),
    );

    expect(result.current.memberId).toBe('m-1');

    act(() => result.current.changeAccount('acc-2'));
    expect(result.current.accountId).toBe('acc-2');
    expect(result.current.memberId).toBe('m-3');
  });

  it('valida concepto e importe antes de guardar', async () => {
    const { result } = renderHook(() => useMovementForm({ accounts: [account] }));

    await act(() => result.current.submit(event));

    expect(result.current.errors).toEqual({
      concept: 'El concepto es obligatorio',
      amount: 'Introduce un importe válido',
    });
    expect(recordMovement).not.toHaveBeenCalled();
  });

  it('crea el movimiento y guarda la recurrencia si se repite', async () => {
    const onSaved = vi.fn();
    const { result } = renderHook(() =>
      useMovementForm({ accounts: [account], onSaved }),
    );

    act(() => {
      result.current.setConcept('Compra');
      result.current.setAmount('25');
      result.current.setRepeat(true);
      result.current.setFrequency('weekly');
    });
    await act(() => result.current.submit(event));

    expect(recordMovement).toHaveBeenCalledWith(
      repositories,
      expect.objectContaining({
        accountId: 'acc-1',
        type: 'expense',
        amountMinor: 2500,
        concept: 'Compra',
        memberId: 'm-1',
        repeat: { frequency: 'weekly' },
      }),
      expect.objectContaining({ today: expect.any(Date) }),
    );
    expect(toast).toHaveBeenCalledWith({ title: 'Movimiento guardado', tone: 'success' });
    expect(onSaved).toHaveBeenCalled();
  });

  it('actualiza un movimiento existente', async () => {
    const { result } = renderHook(() =>
      useMovementForm({ accounts: [account], movement }),
    );

    act(() => result.current.setAmount('99,99'));
    await act(() => result.current.submit(event));

    expect(updateMovement).toHaveBeenCalledWith(
      repositories,
      'mov-1',
      expect.objectContaining({ amountMinor: 9999, concept: 'Café', memberId: 'm-2' }),
    );
    expect(toast).toHaveBeenCalledWith({ title: 'Movimiento actualizado', tone: 'success' });
  });

  it('muestra el error de guardado sin cerrar el formulario', async () => {
    recordMovement.mockRejectedValue(new Error('Cuenta archivada'));
    const { result } = renderHook(() => useMovementForm({ accounts: [account] }));

    act(() => {
      result.current.setConcept('Compra');
      result.current.setAmount('25');
    });
    await act(() => result.current.submit(event));

    expect(toast).toHaveBeenCalledWith({
      title: 'Revisa los datos',
      description: 'Cuenta archivada',
      tone: 'error',
    });
    expect(result.current.saving).toBe(false);
  });
});
