import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { FormEvent } from 'react';
import type { Account, Group, GroupExpense, Recurrence } from '@akari/domain';

const addGroupExpense = vi.hoisted(() => vi.fn());
const updateGroupExpense = vi.hoisted(() => vi.fn());
const toast = vi.hoisted(() => vi.fn());

vi.mock('@web/components/providers', () => ({
  useData: () => ({ repositories: { name: 'repositories' } }),
}));

vi.mock('@akari/domain', async () => {
  const actual = await vi.importActual<typeof import('@akari/domain')>('@akari/domain');
  return { ...actual, addGroupExpense, updateGroupExpense };
});

vi.mock('@akari/ui', async () => {
  const actual = await vi.importActual<typeof import('@akari/ui')>('@akari/ui');
  return { ...actual, useToast: () => ({ toast }) };
});

import { useGroupExpenseForm } from '@web/hooks/forms/use-group-expense-form';

const repositories = { name: 'repositories' };

const group: Group = {
  id: 'group-1',
  name: 'Piso',
  currency: 'EUR',
  members: [
    { id: 'm-1', name: 'Ana', role: 'admin' },
    { id: 'm-2', name: 'Luis', role: 'editor' },
  ],
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

const accounts: Account[] = [
  {
    id: 'acc-1',
    name: 'Cuenta piso',
    type: 'joint',
    currency: 'EUR',
    initialBalanceMinor: 100000,
    bankId: 'other',
    includeInTotal: true,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  },
];

const expense: GroupExpense = {
  id: 'exp-1',
  groupId: 'group-1',
  payerMemberId: 'm-1',
  amountMinor: 12000,
  currency: 'EUR',
  accountId: 'acc-1',
  splitMode: 'equal',
  shares: [
    { memberId: 'm-1', amountMinor: 6000 },
    { memberId: 'm-2', amountMinor: 6000 },
  ],
  date: '2026-11-10',
  concept: 'Luz',
  createdAt: '2026-11-10T00:00:00.000Z',
};

const event = { preventDefault: vi.fn() } as unknown as FormEvent<HTMLFormElement>;

beforeEach(() => {
  for (const fn of [addGroupExpense, updateGroupExpense, toast]) fn.mockReset();
  addGroupExpense.mockResolvedValue(undefined);
  updateGroupExpense.mockResolvedValue(undefined);
});

describe('useGroupExpenseForm', () => {
  it('reparte el importe a partes iguales y expone el destino', () => {
    const { result } = renderHook(() =>
      useGroupExpenseForm({ group, accounts, memberIncomes: {} }),
    );

    act(() => result.current.setAmount('100'));

    expect(result.current.memberIds).toEqual(['m-1', 'm-2']);
    expect(result.current.amountMinor).toBe(10000);
    expect(result.current.perShare).toBe(5000);
    expect(result.current.equalShare).toBe(true);
    expect(result.current.payerName).toBe('Ana');
    expect(result.current.destination).toBe('Piso');
  });

  it('valida concepto y participantes', async () => {
    const { result } = renderHook(() => useGroupExpenseForm({ group, accounts }));

    await act(() => result.current.submit(event));
    expect(result.current.error).toBe('El concepto es obligatorio');

    act(() => {
      result.current.setConcept('Cena');
      result.current.setSelected('m-1', false);
      result.current.setSelected('m-2', false);
      result.current.setAmount('40');
    });
    await act(() => result.current.submit(event));
    expect(result.current.error).toBe('Selecciona al menos un participante');
    expect(addGroupExpense).not.toHaveBeenCalled();
  });

  it('guarda el gasto y limpia el formulario', async () => {
    const onSaved = vi.fn();
    const { result } = renderHook(() =>
      useGroupExpenseForm({ group, accounts, onSaved }),
    );

    act(() => {
      result.current.setConcept('Cena');
      result.current.setAmount('40');
      result.current.setAccountId('acc-1');
    });
    await act(() => result.current.submit(event));

    expect(addGroupExpense).toHaveBeenCalledWith(
      repositories,
      expect.objectContaining({
        groupId: 'group-1',
        payerMemberId: 'm-1',
        amountMinor: 4000,
        accountId: 'acc-1',
        splitMode: 'equal',
        concept: 'Cena',
        shares: [
          { memberId: 'm-1', amountMinor: 2000 },
          { memberId: 'm-2', amountMinor: 2000 },
        ],
      }),
    );
    expect(toast).toHaveBeenCalledWith({ title: 'Gasto grupal guardado', tone: 'success' });
    expect(onSaved).toHaveBeenCalled();
    expect(result.current.concept).toBe('');
    expect(result.current.amount).toBe('');
  });

  it('exige tipo de cambio si la divisa no es la del grupo', async () => {
    const { result } = renderHook(() => useGroupExpenseForm({ group, accounts }));

    act(() => {
      result.current.setConcept('Hotel');
      result.current.setAmount('100');
      result.current.setCurrency('USD');
    });
    await act(() => result.current.submit(event));
    expect(result.current.error).toBe('Indica el tipo de cambio aplicado');

    act(() => result.current.setRate('0,92'));
    await act(() => result.current.submit(event));
    expect(addGroupExpense).toHaveBeenCalledWith(
      repositories,
      expect.objectContaining({
        originalAmountMinor: 10000,
        originalCurrency: 'USD',
        exchangeRate: 0.92,
        amountMinor: 9200,
      }),
    );
  });

  it('actualiza un gasto existente sin limpiar el formulario', async () => {
    const { result } = renderHook(() =>
      useGroupExpenseForm({ group, accounts, expense }),
    );

    act(() => result.current.setConcept('Luz de noviembre'));
    await act(() => result.current.submit(event));

    expect(updateGroupExpense).toHaveBeenCalledWith(
      repositories,
      'exp-1',
      expect.objectContaining({ concept: 'Luz de noviembre', amountMinor: 12000 }),
    );
    expect(result.current.concept).toBe('Luz de noviembre');
  });

  it('resuelve los ingresos por el mes de la fecha del gasto', () => {
    const monthlyGroup: Group = {
      ...group,
      members: [
        {
          id: 'm-1',
          name: 'Ana',
          role: 'admin',
          accountId: 'acc-1',
          incomeMode: 'recurrences',
          incomeRecurrenceIds: ['rec-1'],
        },
        { id: 'm-2', name: 'Luis', role: 'editor' },
      ],
    };
    const recurrences: Recurrence[] = [
      {
        id: 'rec-1',
        accountId: 'acc-1',
        type: 'income',
        amountMinor: 200000,
        currency: 'EUR',
        concept: 'Nómina',
        category: 'Ingresos',
        frequency: 'monthly',
        nextDate: '2026-10-01',
        rateHistory: [
          { effectiveMonth: '2026-10', amountMinor: 100000, frequency: 'monthly' },
          { effectiveMonth: '2026-11', amountMinor: 200000, frequency: 'monthly' },
        ],
        createdAt: '2026-10-01T00:00:00.000Z',
      },
    ];
    const { result } = renderHook(() =>
      useGroupExpenseForm({ group: monthlyGroup, accounts, recurrences }),
    );

    act(() => {
      result.current.setDate('2026-10-15');
      result.current.setMode('income');
      result.current.setAmount('300');
    });
    expect(result.current.resolvedMemberIncomes).toEqual({ 'm-1': 100000, 'm-2': 0 });
    expect(result.current.preview.shares).toEqual([
      { memberId: 'm-1', amountMinor: 30000 },
      { memberId: 'm-2', amountMinor: 0 },
    ]);

    act(() => result.current.setDate('2026-11-15'));
    expect(result.current.resolvedMemberIncomes['m-1']).toBe(200000);
  });
});
