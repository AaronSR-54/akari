import { describe, expect, it } from 'vitest';
import type { Recurrence, Transfer } from '@akari/domain';
import {
  formatMemberIncomeInput,
  incomeRecurrenceOptions,
  initialMemberIncomeDrafts,
  isInvalidMemberIncome,
  memberIncomeState,
  parseMemberIncome,
  settledTransfersSorted,
} from '@web/lib/group-detail';

function transfer(overrides: Partial<Transfer>): Transfer {
  return {
    id: 'tr',
    groupId: 'grp-1',
    fromMemberId: 'm1',
    toMemberId: 'm2',
    amountMinor: 1000,
    currency: 'EUR',
    status: 'settled',
    createdAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  };
}

describe('ingreso de miembro', () => {
  const recurrence = (overrides: Partial<Recurrence>): Recurrence => ({
    id: 'r1',
    accountId: 'acc1',
    type: 'income',
    amountMinor: 200000,
    currency: 'EUR',
    concept: 'Nómina',
    category: 'Ingresos',
    frequency: 'monthly',
    nextDate: '2026-01-01',
    createdAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  });

  it('formatea el ingreso para el input', () => {
    expect(formatMemberIncomeInput(120000)).toBe('1.200,00');
    expect(formatMemberIncomeInput(0)).toBe('');
    expect(formatMemberIncomeInput(null)).toBe('');
  });

  it('parsea y valida el ingreso', () => {
    expect(parseMemberIncome('1.200,00', 'EUR')).toBe(120000);
    expect(parseMemberIncome('', 'EUR')).toBeNull();
    expect(isInvalidMemberIncome('0', 0)).toBe(true);
    expect(isInvalidMemberIncome('abc', null)).toBe(true);
    expect(isInvalidMemberIncome('', null)).toBe(false);
    expect(isInvalidMemberIncome('100,00', 10000)).toBe(false);
  });

  it('lista las recurrencias de ingreso de la cuenta normalizadas por mes', () => {
    const recurrences: Recurrence[] = [
      recurrence({ id: 'r1' }),
      recurrence({
        id: 'r2',
        concept: 'Extra',
        amountMinor: 120000,
        frequency: 'yearly',
        rateHistory: [{ effectiveMonth: '2026-01', amountMinor: 120000, frequency: 'yearly' }],
      }),
      recurrence({ id: 'r3', type: 'expense' }),
      recurrence({ id: 'r4', accountId: 'acc2' }),
      recurrence({ id: 'r5', currency: 'USD' }),
    ];
    expect(incomeRecurrenceOptions(recurrences, 'acc1', 'EUR', '2026-02')).toEqual([
      { id: 'r1', concept: 'Nómina', frequency: 'monthly', monthlyIncomeMinor: 200000 },
      { id: 'r2', concept: 'Extra', frequency: 'yearly', monthlyIncomeMinor: 10000 },
    ]);
    expect(incomeRecurrenceOptions(recurrences, null, 'EUR', '2026-02')).toEqual([]);
  });

  it('resuelve modo, selección efectiva e ingreso del miembro', () => {
    const recurrences = [
      recurrence({ id: 'r1', amountMinor: 200000 }),
      recurrence({ id: 'r2', amountMinor: 50000 }),
    ];
    expect(
      memberIncomeState(
        { id: 'm1', name: 'Marta', role: 'editor', accountId: 'acc1' },
        recurrences,
        'EUR',
        '2026-02',
      ),
    ).toEqual({ mode: 'recurrences', selectedRecurrenceIds: ['r1'], incomeMinor: 200000 });
    expect(
      memberIncomeState(
        {
          id: 'm2',
          name: 'Marta',
          role: 'editor',
          accountId: 'acc1',
          incomeMode: 'recurrences',
          incomeRecurrenceIds: ['r1', 'r2'],
        },
        recurrences,
        'EUR',
        '2026-02',
      ),
    ).toEqual({
      mode: 'recurrences',
      selectedRecurrenceIds: ['r1', 'r2'],
      incomeMinor: 250000,
    });
    expect(
      memberIncomeState(
        {
          id: 'm3',
          name: 'Marta',
          role: 'editor',
          accountId: 'acc1',
          incomeMode: 'manual',
          monthlyIncomeMinor: 123400,
        },
        recurrences,
        'EUR',
        '2026-02',
      ),
    ).toEqual({ mode: 'manual', selectedRecurrenceIds: ['r1'], incomeMinor: 123400 });
    expect(
      memberIncomeState(
        { id: 'm4', name: 'Luis', role: 'editor', monthlyIncomeMinor: 90000 },
        recurrences,
        'EUR',
        '2026-02',
      ),
    ).toEqual({ mode: 'manual', selectedRecurrenceIds: [], incomeMinor: 90000 });
  });

  it('prepara los borradores iniciales del paso de ingresos', () => {
    const recurrences = [
      recurrence({ id: 'r1', amountMinor: 200000 }),
      recurrence({ id: 'r2', amountMinor: 50000 }),
    ];
    expect(
      initialMemberIncomeDrafts(
        {
          id: 'g1',
          name: 'Piso',
          currency: 'EUR',
          members: [
            { id: 'm1', name: 'Ana', role: 'admin', monthlyIncomeMinor: 220000 },
            {
              id: 'm2',
              name: 'Luis',
              role: 'editor',
              accountId: 'acc1',
              incomeMode: 'recurrences',
              incomeRecurrenceIds: ['r1', 'r2'],
            },
          ],
          createdAt: '2026-01-01T00:00:00.000Z',
          updatedAt: '2026-01-01T00:00:00.000Z',
        },
        recurrences,
        '2026-02',
      ),
    ).toEqual({
      m1: { selectedRecurrenceIds: [], manualIncome: '2.200,00' },
      m2: { selectedRecurrenceIds: ['r1', 'r2'], manualIncome: '' },
    });
  });
});

describe('settledTransfersSorted', () => {
  it('ordena por fecha de liquidación o creación descendente', () => {
    const sorted = settledTransfersSorted([
      transfer({ id: 'old', settledAt: '2026-01-01T00:00:00.000Z' }),
      transfer({ id: 'new', settledAt: '2026-03-01T00:00:00.000Z' }),
      transfer({ id: 'created', settledAt: null, createdAt: '2026-02-01T00:00:00.000Z' }),
    ]);

    expect(sorted.map((item) => item.id)).toEqual(['new', 'created', 'old']);
  });
});
