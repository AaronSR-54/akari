import { describe, expect, it } from 'vitest';
import type { Movement, Recurrence } from '@akari/domain';
import { buildRecurrenceDetailView } from '@web/lib/recurrence-detail';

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
  createdAt: '2026-01-01',
};

function movement(overrides: Partial<Movement>): Movement {
  return {
    id: 'mov',
    accountId: 'acc-1',
    type: 'expense',
    amountMinor: 1299,
    currency: 'EUR',
    date: '2026-11-01',
    concept: 'Vídeo',
    category: 'Suscripciones',
    recurrenceId: 'rec-1',
    createdAt: '2026-11-01T00:00:00.000Z',
    ...overrides,
  };
}

describe('buildRecurrenceDetailView', () => {
  it('separa los movimientos registrados y suma su importe', () => {
    const view = buildRecurrenceDetailView({
      recurrence,
      movements: [
        movement({ id: 'a', date: '2026-10-01' }),
        movement({ id: 'b', date: '2026-11-01' }),
        movement({ id: 'income', type: 'income' }),
        movement({ id: 'other', recurrenceId: 'rec-2' }),
      ],
      today: '2026-11-29',
    });

    expect(view.registered.map((item) => item.id)).toEqual(['a', 'b']);
    expect(view.registeredTotal).toBe(2598);
    expect(view.paidWord).toBe('Pagado');
    expect(view.entries.length).toBeGreaterThanOrEqual(2);
  });

  it('usa «Cobrado» para los ingresos', () => {
    const view = buildRecurrenceDetailView({
      recurrence: { ...recurrence, type: 'income' },
      movements: [],
      today: '2026-11-29',
    });

    expect(view.paidWord).toBe('Cobrado');
  });
});
