import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const deleteInstallmentPlan = vi.hoisted(() => vi.fn());
const finishInstallmentPlan = vi.hoisted(() => vi.fn());
const registerInstallment = vi.hoisted(() => vi.fn());
const reopenInstallmentPlan = vi.hoisted(() => vi.fn());
const updateFirstDueDate = vi.hoisted(() => vi.fn());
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
    deleteInstallmentPlan,
    finishInstallmentPlan,
    registerInstallment,
    reopenInstallmentPlan,
    updateInstallmentPlanFirstDueDate: updateFirstDueDate,
  };
});

vi.mock('@akari/ui', async () => {
  const actual = await vi.importActual<typeof import('@akari/ui')>('@akari/ui');
  return { ...actual, useToast: () => ({ toast }) };
});

import { useInstallmentDetailActions } from '@web/hooks/screens/use-installment-detail-actions';

const today = '2026-12-03';
const scheduled = '2026-12-10';

beforeEach(() => {
  for (const fn of [deleteInstallmentPlan, finishInstallmentPlan, registerInstallment, reopenInstallmentPlan, updateFirstDueDate, push, toast]) {
    fn.mockReset();
  }
  registerInstallment.mockResolvedValue(undefined);
  updateFirstDueDate.mockResolvedValue(undefined);
  finishInstallmentPlan.mockResolvedValue(undefined);
  reopenInstallmentPlan.mockResolvedValue(undefined);
  deleteInstallmentPlan.mockResolvedValue(undefined);
});

describe('acciones del detalle de cuota', () => {
  it('registra la cuota hoy o en su fecha', async () => {
    const { result } = renderHook(() => useInstallmentDetailActions({ planId: 'plan-1', today }));

    act(() => result.current.openRegister());
    expect(result.current.confirmRegister).toBe(true);
    expect(result.current.paymentDateMode).toBe('today');

    await act(() => result.current.register(scheduled));
    expect(registerInstallment).toHaveBeenCalledWith(expect.anything(), 'plan-1', { date: today });
    expect(result.current.confirmRegister).toBe(false);

    act(() => {
      result.current.openRegister();
      result.current.setPaymentDateMode('scheduled');
    });
    await act(() => result.current.register(scheduled));
    expect(registerInstallment).toHaveBeenLastCalledWith(expect.anything(), 'plan-1', {
      date: scheduled,
    });
  });

  it('valida y guarda la fecha base', async () => {
    const { result } = renderHook(() => useInstallmentDetailActions({ planId: 'plan-1', today }));

    act(() => result.current.openDateModal('2026-12-01'));
    expect(result.current.firstDueDate).toBe('2026-12-01');

    act(() => result.current.setFirstDueDate(''));
    await act(() => result.current.saveDate());
    expect(result.current.dateError).toBe('La fecha es obligatoria');
    expect(updateFirstDueDate).not.toHaveBeenCalled();

    act(() => result.current.setFirstDueDate('2026-12-15'));
    await act(() => result.current.saveDate());
    expect(updateFirstDueDate).toHaveBeenCalledWith(expect.anything(), 'plan-1', '2026-12-15');
    expect(result.current.dateOpen).toBe(false);
  });

  it('finaliza, reactiva y elimina con navegación', async () => {
    const { result } = renderHook(() => useInstallmentDetailActions({ planId: 'plan-1', today }));

    await act(() => result.current.finish());
    expect(finishInstallmentPlan).toHaveBeenCalledWith(expect.anything(), 'plan-1', today);

    await act(() => result.current.reopen());
    expect(reopenInstallmentPlan).toHaveBeenCalledWith(expect.anything(), 'plan-1');

    await act(() => result.current.remove());
    expect(deleteInstallmentPlan).toHaveBeenCalledWith(expect.anything(), 'plan-1');
    expect(push).toHaveBeenCalledWith('/pagos');
  });
});
