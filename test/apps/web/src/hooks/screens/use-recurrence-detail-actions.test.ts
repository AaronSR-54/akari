import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Recurrence } from '@akari/domain';

const deleteRecurrence = vi.hoisted(() => vi.fn());
const payRecurrence = vi.hoisted(() => vi.fn());
const setRecurrencePaused = vi.hoisted(() => vi.fn());
const updateRecurrence = vi.hoisted(() => vi.fn());
const push = vi.hoisted(() => vi.fn());
const toast = vi.hoisted(() => vi.fn());

vi.mock('next/navigation', () => ({ useRouter: () => ({ push }) }));

vi.mock('@web/components/providers', () => ({
  useData: () => ({ repositories: {} }),
}));

vi.mock('@akari/domain', async () => {
  const actual = await vi.importActual<typeof import('@akari/domain')>('@akari/domain');
  return {
    ...actual,
    deleteRecurrence,
    payRecurrence,
    setRecurrencePaused,
    updateRecurrence,
  };
});

vi.mock('@akari/ui', async () => {
  const actual = await vi.importActual<typeof import('@akari/ui')>('@akari/ui');
  return { ...actual, useToast: () => ({ toast }) };
});

import { useRecurrenceDetailActions } from '@web/hooks/screens/use-recurrence-detail-actions';
import { CURRENT_USER } from '@web/lib/current-user';

const today = '2026-12-03';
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
  createdAt: '2026-11-01T00:00:00.000Z',
};

beforeEach(() => {
  for (const fn of [deleteRecurrence, payRecurrence, setRecurrencePaused, updateRecurrence, push, toast]) {
    fn.mockReset();
  }
  payRecurrence.mockResolvedValue(undefined);
  setRecurrencePaused.mockResolvedValue(undefined);
  updateRecurrence.mockResolvedValue(undefined);
  deleteRecurrence.mockResolvedValue(undefined);
});

describe('acciones del detalle de recurrencia', () => {
  it('registra el pago hoy o en la próxima fecha', async () => {
    const { result } = renderHook(() =>
      useRecurrenceDetailActions({ recurrence, today }),
    );

    act(() => result.current.openRegister());
    await act(() => result.current.register());
    expect(payRecurrence).toHaveBeenCalledWith(expect.anything(), 'rec-1', {
      date: today,
      currentMemberName: CURRENT_USER.name,
    });

    act(() => {
      result.current.openRegister();
      result.current.setPaymentDateMode('scheduled');
    });
    await act(() => result.current.register());
    expect(payRecurrence).toHaveBeenLastCalledWith(expect.anything(), 'rec-1', {
      date: recurrence.nextDate,
      currentMemberName: CURRENT_USER.name,
    });
  });

  it('pausa y reanuda según el estado actual', async () => {
    const { result } = renderHook(() =>
      useRecurrenceDetailActions({ recurrence, today }),
    );

    await act(() => result.current.togglePause());
    expect(setRecurrencePaused).toHaveBeenCalledWith(expect.anything(), 'rec-1', true);

    const paused = { ...recurrence, paused: true };
    const second = renderHook(() =>
      useRecurrenceDetailActions({ recurrence: paused, today }),
    );
    await act(() => second.result.current.togglePause());
    expect(setRecurrencePaused).toHaveBeenLastCalledWith(expect.anything(), 'rec-1', false);
  });

  it('valida la fecha y finaliza con confirmación', async () => {
    const { result } = renderHook(() =>
      useRecurrenceDetailActions({ recurrence, today }),
    );

    act(() => result.current.openDateModal());
    act(() => result.current.setNextDate(''));
    await act(() => result.current.saveDate());
    expect(result.current.dateError).toBe('La fecha es obligatoria');

    act(() => result.current.setNextDate('2027-01-07'));
    await act(() => result.current.saveDate());
    expect(updateRecurrence).toHaveBeenCalledWith(
      expect.anything(),
      'rec-1',
      expect.objectContaining({ nextDate: '2027-01-07' }),
    );

    await act(() => result.current.remove());
    expect(deleteRecurrence).toHaveBeenCalledWith(expect.anything(), 'rec-1');
    expect(push).toHaveBeenCalledWith('/pagos');
  });
});
