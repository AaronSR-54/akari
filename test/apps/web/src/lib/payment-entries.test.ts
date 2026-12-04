import { describe, expect, it } from 'vitest';
import type { Movement } from '@akari/domain';
import { groupMovementsByRecurrence, recurrencePaymentEntries } from '@web/lib/payment-entries';

const TODAY = '2026-11-29';

function movement(overrides: Partial<Movement> = {}): Movement {
  return {
    id: 'mov-1',
    accountId: 'acc-1',
    type: 'expense',
    amountMinor: 1000,
    currency: 'EUR',
    date: '2026-10-01',
    concept: 'Suscripción',
    category: 'Ocio',
    createdAt: '2026-10-01T00:00:00.000Z',
    ...overrides,
  };
}

describe('groupMovementsByRecurrence', () => {
  it('agrupa por recurrencia e ignora los movimientos sueltos', () => {
    const groups = groupMovementsByRecurrence([
      movement({ id: 'a', recurrenceId: 'rec-1' }),
      movement({ id: 'b', recurrenceId: 'rec-1' }),
      movement({ id: 'c', recurrenceId: 'rec-2' }),
      movement({ id: 'loose' }),
    ]);

    expect([...groups.keys()].sort()).toEqual(['rec-1', 'rec-2']);
    expect(groups.get('rec-1')?.map((item) => item.id)).toEqual(['a', 'b']);
    expect(groups.get('rec-2')?.map((item) => item.id)).toEqual(['c']);
  });

  it('devuelve un mapa vacío sin movimientos', () => {
    expect(groupMovementsByRecurrence([]).size).toBe(0);
  });
});

describe('recurrencePaymentEntries con movimientos ya agrupados', () => {
  it('solo incluye los pagos de la recurrencia que recibe', () => {
    const recurrence = {
      id: 'rec-1',
      accountId: 'acc-1',
      type: 'expense' as const,
      amountMinor: 1000,
      currency: 'EUR',
      concept: 'Suscripción',
      category: 'Ocio',
      frequency: 'monthly' as const,
      nextDate: '2026-12-01',
      createdAt: '2026-10-01T00:00:00.000Z',
    };

    const entries = recurrencePaymentEntries(
      recurrence,
      [movement({ id: 'paid', recurrenceId: 'rec-1' })],
      TODAY,
    );

    expect(entries.filter((entry) => entry.status === 'paid')).toHaveLength(1);
    expect(entries.filter((entry) => entry.status === 'paid')[0]?.id).toBe('movement-paid');
  });
});
