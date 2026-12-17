import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { FormEvent } from 'react';
import type { Account, Recurrence } from '@akari/domain';

const createRecurrence = vi.hoisted(() => vi.fn());
const updateRecurrence = vi.hoisted(() => vi.fn());
const toast = vi.hoisted(() => vi.fn());

vi.mock('@web/components/providers', () => ({
  useData: () => ({ repositories: { name: 'repositories' } }),
}));

vi.mock('@akari/domain', async () => {
  const actual = await vi.importActual<typeof import('@akari/domain')>('@akari/domain');
  return { ...actual, createRecurrence, updateRecurrence };
});

vi.mock('@akari/ui', async () => {
  const actual = await vi.importActual<typeof import('@akari/ui')>('@akari/ui');
  return { ...actual, useToast: () => ({ toast }) };
});

import { useRecurrenceForm } from '@web/hooks/forms/use-recurrence-form';

const repositories = { name: 'repositories' };

const account: Account = {
  id: 'acc-1',
  name: 'Cuenta diaria',
  type: 'personal',
  currency: 'EUR',
  initialBalanceMinor: 100000,
  bankId: 'other',
  includeInTotal: true,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

const recurrence: Recurrence = {
  id: 'rec-1',
  accountId: 'acc-1',
  type: 'expense',
  amountMinor: 1299,
  currency: 'EUR',
  concept: 'Vídeo',
  category: 'Suscripciones',
  frequency: 'monthly',
  nextDate: '2026-12-07',
  endDate: null,
  createdAt: '2026-11-01T00:00:00.000Z',
};

const event = { preventDefault: vi.fn() } as unknown as FormEvent<HTMLFormElement>;

beforeEach(() => {
  for (const fn of [createRecurrence, updateRecurrence, toast]) fn.mockReset();
  createRecurrence.mockResolvedValue(undefined);
  updateRecurrence.mockResolvedValue(undefined);
});

describe('useRecurrenceForm', () => {
  it('parte de la recurrencia existente', () => {
    const { result } = renderHook(() =>
      useRecurrenceForm({ accounts: [account], recurrence }),
    );

    expect(result.current.accountId).toBe('acc-1');
    expect(result.current.amount).toBe('12,99');
    expect(result.current.concept).toBe('Vídeo');
    expect(result.current.category).toBe('Suscripciones');
    expect(result.current.nextDate).toBe('2026-12-07');
    expect(result.current.editing).toBe(true);
  });

  it('valida importe, concepto, fecha y rango de fin', async () => {
    const { result } = renderHook(() => useRecurrenceForm({ accounts: [account] }));

    act(() => {
      result.current.setNextDate('');
      result.current.setEndDate('2026-01-01');
    });
    await act(() => result.current.submit(event));

    expect(result.current.errors).toMatchObject({
      amount: 'El importe debe ser mayor que cero',
      concept: 'El concepto es obligatorio',
      nextDate: 'La próxima fecha es obligatoria',
    });
    expect(createRecurrence).not.toHaveBeenCalled();
  });

  it('crea la recurrencia', async () => {
    const onSaved = vi.fn();
    const { result } = renderHook(() =>
      useRecurrenceForm({ accounts: [account], onSaved }),
    );

    act(() => {
      result.current.setConcept('Gimnasio');
      result.current.setAmount('39,90');
      result.current.setFrequency('yearly');
    });
    await act(() => result.current.submit(event));

    expect(createRecurrence).toHaveBeenCalledWith(
      repositories,
      expect.objectContaining({
        accountId: 'acc-1',
        type: 'expense',
        amountMinor: 3990,
        concept: 'Gimnasio',
        category: 'Suscripciones',
        frequency: 'yearly',
        endDate: null,
      }),
      expect.objectContaining({ today: expect.any(Date) }),
    );
    expect(toast).toHaveBeenCalledWith({ title: 'Recurrencia creada', tone: 'success' });
    expect(onSaved).toHaveBeenCalled();
  });

  it('actualiza la recurrencia sin tocar la cuenta', async () => {
    const { result } = renderHook(() =>
      useRecurrenceForm({ accounts: [account], recurrence }),
    );

    act(() => result.current.setAmount('14,99'));
    await act(() => result.current.submit(event));

    expect(updateRecurrence).toHaveBeenCalledWith(
      repositories,
      'rec-1',
      expect.objectContaining({ amountMinor: 1499, concept: 'Vídeo', nextDate: '2026-12-07' }),
      expect.objectContaining({ today: expect.any(Date) }),
    );
    expect(toast).toHaveBeenCalledWith({ title: 'Recurrencia actualizada', tone: 'success' });
  });

  it('informa del error de guardado', async () => {
    createRecurrence.mockRejectedValue(new Error('Sin conexión'));
    const { result } = renderHook(() => useRecurrenceForm({ accounts: [account] }));

    act(() => {
      result.current.setConcept('Gimnasio');
      result.current.setAmount('39,90');
    });
    await act(() => result.current.submit(event));

    expect(toast).toHaveBeenCalledWith({
      title: 'Revisa los datos',
      description: 'Sin conexión',
      tone: 'error',
    });
    expect(result.current.saving).toBe(false);
  });
});
