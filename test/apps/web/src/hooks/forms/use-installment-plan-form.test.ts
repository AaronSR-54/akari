import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { FormEvent } from 'react';
import type { Account, InstallmentPlan } from '@akari/domain';

const createInstallmentPlan = vi.hoisted(() => vi.fn());
const updateInstallmentPlan = vi.hoisted(() => vi.fn());
const toast = vi.hoisted(() => vi.fn());

vi.mock('@web/components/providers', () => ({
  useData: () => ({ repositories: { name: 'repositories' } }),
}));

vi.mock('@akari/domain', async () => {
  const actual = await vi.importActual<typeof import('@akari/domain')>('@akari/domain');
  return { ...actual, createInstallmentPlan, updateInstallmentPlan };
});

vi.mock('@akari/ui', async () => {
  const actual = await vi.importActual<typeof import('@akari/ui')>('@akari/ui');
  return { ...actual, useToast: () => ({ toast }) };
});

import { useInstallmentPlanForm } from '@web/hooks/forms/use-installment-plan-form';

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

const plan: InstallmentPlan = {
  id: 'plan-1',
  accountId: 'acc-1',
  concept: 'Portátil',
  totalMinor: 120000,
  currency: 'EUR',
  installments: 12,
  paidInstallments: 3,
  firstDueDate: '2026-11-15',
  frequency: 'monthly',
  createdAt: '2026-11-01T00:00:00.000Z',
};

const event = { preventDefault: vi.fn() } as unknown as FormEvent<HTMLFormElement>;

beforeEach(() => {
  for (const fn of [createInstallmentPlan, updateInstallmentPlan, toast]) fn.mockReset();
  createInstallmentPlan.mockResolvedValue(plan);
  updateInstallmentPlan.mockResolvedValue(plan);
});

describe('useInstallmentPlanForm', () => {
  it('calcula la cuota y el resumen al indicar total y número de cuotas', () => {
    const { result } = renderHook(() =>
      useInstallmentPlanForm({ accounts: [account] }),
    );

    act(() => result.current.setTotal('1200'));
    act(() => result.current.setConcept('Portátil'));
    act(() => result.current.setInstallments('12'));

    expect(result.current.total).toBe('1200,00');
    expect(result.current.installments).toBe('12');
    expect(result.current.installmentAmount).toBe('100,00');
    expect(result.current.endDate).not.toBe('');
    expect(result.current.summaryText).toMatch(/12 cuotas/);
  });

  it('valida los campos obligatorios y el capital', async () => {
    const { result } = renderHook(() =>
      useInstallmentPlanForm({ accounts: [account] }),
    );

    await act(() => result.current.submit(event));
    expect(result.current.errors.concept).toBe('El concepto es obligatorio');
    expect(createInstallmentPlan).not.toHaveBeenCalled();

    act(() => {
      result.current.setConcept('Portátil');
      result.current.setTotal('1200');
      result.current.setInstallments('12');
      result.current.setPrincipal('2000');
    });
    await act(() => result.current.submit(event));
    expect(result.current.errors.principalMinor).toBe(
      'El capital no puede superar el importe total',
    );
  });

  it('calcula los intereses sobre el capital financiado', () => {
    const { result } = renderHook(() =>
      useInstallmentPlanForm({ accounts: [account] }),
    );

    act(() => {
      result.current.setTotal('1200');
      result.current.setInstallments('12');
      result.current.setPrincipal('1000');
    });

    expect(result.current.interest).toEqual({ minor: 20000, percent: 20 });
    expect(result.current.interestMessage).toBe('Sobre el capital financiado.');
  });

  it('crea el plan de plazos', async () => {
    const onSaved = vi.fn();
    const { result } = renderHook(() =>
      useInstallmentPlanForm({ accounts: [account], onSaved }),
    );

    act(() => {
      result.current.setConcept('Portátil');
      result.current.setTotal('1200');
      result.current.setInstallments('12');
    });
    await act(() => result.current.submit(event));

    expect(createInstallmentPlan).toHaveBeenCalledWith(
      repositories,
      expect.objectContaining({
        accountId: 'acc-1',
        concept: 'Portátil',
        totalMinor: 120000,
        installments: 12,
        installmentAmountMinor: 10000,
        frequency: 'monthly',
        downPaymentMinor: null,
        finalPaymentMinor: null,
      }),
      expect.objectContaining({ today: expect.any(Date) }),
    );
    expect(toast).toHaveBeenCalledWith({ title: 'Plan de plazos creado', tone: 'success' });
    expect(onSaved).toHaveBeenCalled();
  });

  it('actualiza un plan existente', async () => {
    const { result } = renderHook(() =>
      useInstallmentPlanForm({ accounts: [account], plan }),
    );

    expect(result.current.editing).toBe(true);
    act(() => result.current.setConcept('Portátil nuevo'));
    await act(() => result.current.submit(event));

    expect(updateInstallmentPlan).toHaveBeenCalledWith(
      repositories,
      'plan-1',
      expect.objectContaining({ concept: 'Portátil nuevo', totalMinor: 120000 }),
    );
    expect(toast).toHaveBeenCalledWith({ title: 'Plan actualizado', tone: 'success' });
  });

  it('muestra el error de guardado', async () => {
    createInstallmentPlan.mockRejectedValue(new Error('Datos inválidos'));
    const { result } = renderHook(() =>
      useInstallmentPlanForm({ accounts: [account] }),
    );

    act(() => {
      result.current.setConcept('Portátil');
      result.current.setTotal('1200');
      result.current.setInstallments('12');
    });
    await act(() => result.current.submit(event));

    expect(toast).toHaveBeenCalledWith({
      title: 'Revisa los datos',
      description: 'Datos inválidos',
      tone: 'error',
    });
    expect(result.current.saving).toBe(false);
  });
});
