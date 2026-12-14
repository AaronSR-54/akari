import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Account, InstallmentPlan, Recurrence } from '@akari/domain';

const state = vi.hoisted(() => ({
  accounts: undefined as Account[] | undefined,
  recurrences: undefined as Recurrence[] | undefined,
  plans: undefined as InstallmentPlan[] | undefined,
  movements: [] as unknown[],
  settings: undefined as { primaryCurrency: string } | undefined,
}));

vi.mock('@web/hooks/data/accounts', () => ({ useAccounts: () => state.accounts }));
vi.mock('@web/hooks/data/recurrences', () => ({ useRecurrences: () => state.recurrences }));
vi.mock('@web/hooks/data/installments', () => ({ useInstallments: () => state.plans }));
vi.mock('@web/hooks/data/movements', () => ({
  useRecurrenceMovements: () => state.movements,
}));
vi.mock('@web/hooks/data/categories', () => ({ useCategoryColors: () => ({}) }));
vi.mock('@web/hooks/data/settings', () => ({ useSettings: () => state.settings }));
vi.mock('@web/hooks/layout/use-sticky-column', () => ({
  useStickyColumn: () => undefined,
}));

import { usePaymentsScreen } from '@web/hooks/screens/use-payments-screen';

const base = {
  currency: 'EUR',
  initialBalanceMinor: 100000,
  bankId: 'other' as const,
  includeInTotal: true,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

const account: Account = { ...base, id: 'acc-1', name: 'Cuenta diaria', type: 'personal' };

const recurrence: Recurrence = {
  id: 'rec-1',
  accountId: 'acc-1',
  type: 'expense',
  amountMinor: 1299,
  currency: 'EUR',
  concept: 'Vídeo',
  category: 'Suscripciones',
  frequency: 'monthly',
  nextDate: '2026-12-01',
  createdAt: '2026-11-01T00:00:00.000Z',
};

const paused: Recurrence = {
  ...recurrence,
  id: 'rec-2',
  concept: 'Gimnasio',
  paused: true,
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

function load() {
  state.accounts = [account];
  state.recurrences = [recurrence, paused];
  state.plans = [plan];
  state.movements = [];
  state.settings = { primaryCurrency: 'EUR' };
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-11-29T12:00:00'));
  load();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('usePaymentsScreen', () => {
  it('queda cargando mientras faltan datos', () => {
    state.accounts = undefined;
    const { result } = renderHook(() => usePaymentsScreen());

    expect(result.current.loading).toBe(true);
    expect(result.current.entries).toEqual([]);
  });

  it('reúne recurrentes y plazos y separa los pausados', () => {
    const { result } = renderHook(() => usePaymentsScreen());

    expect(result.current.loading).toBe(false);
    expect(result.current.empty).toBe(false);
    expect(result.current.entries.map((entry) => entry.kind).sort()).toEqual([
      'installment',
      'recurrence',
      'recurrence',
    ]);
    expect(result.current.pausedEntries.map((entry) => entry.concept)).toEqual(['Gimnasio']);
    expect(result.current.monthGroups.length).toBeGreaterThan(0);
    expect(result.current.today).toBe('2026-11-29');
  });

  it('filtra el calendario y la lista por tipo', () => {
    const { result } = renderHook(() => usePaymentsScreen());
    const kinds = () =>
      new Set(result.current.monthGroups.flatMap((group) => group.entries).map((entry) => entry.kind));

    expect(kinds()).toEqual(new Set(['recurrence', 'installment']));

    act(() => result.current.setFilter('recurrences'));
    expect(kinds()).toEqual(new Set(['recurrence']));

    act(() => result.current.setFilter('installments'));
    expect(kinds()).toEqual(new Set(['installment']));
  });

  it('marca el estado vacío sin recurrencias ni planes', () => {
    state.recurrences = [];
    state.plans = [];
    const { result } = renderHook(() => usePaymentsScreen());

    expect(result.current.empty).toBe(true);
    expect(result.current.monthGroups).toEqual([]);
  });

  it('filtra las entradas y el calendario por cuenta', () => {
    const otherAccount: Account = { ...account, id: 'acc-2', name: 'Cuenta conjunta' };
    const otherRecurrence: Recurrence = {
      ...recurrence,
      id: 'rec-3',
      accountId: 'acc-2',
      concept: 'Luz',
      nextDate: '2026-12-05',
    };
    state.accounts = [account, otherAccount];
    state.recurrences = [recurrence, paused, otherRecurrence];
    state.plans = [plan];
    const { result } = renderHook(() => usePaymentsScreen());

    act(() => result.current.setAccountId('acc-2'));
    expect(result.current.entries.map((entry) => entry.concept)).toEqual(['Luz']);
    expect(
      new Set(
        result.current.monthGroups
          .flatMap((group) => group.entries)
          .map((entry) => entry.concept),
      ),
    ).toEqual(new Set(['Luz']));
    expect(result.current.pausedEntries).toEqual([]);

    act(() => result.current.setAccountId(''));
    expect(result.current.entries.map((entry) => entry.kind).sort()).toEqual([
      'installment',
      'recurrence',
      'recurrence',
      'recurrence',
    ]);
  });
});
