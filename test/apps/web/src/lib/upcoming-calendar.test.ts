import { describe, expect, it } from 'vitest';
import type { InstallmentPlan, Recurrence } from '@akari/domain';
import { upcomingEntryAmount, upcomingEntryMeta } from '@web/lib/upcoming-calendar';
import type { UpcomingEntry } from '@web/lib/upcoming';

const plan: InstallmentPlan = {
  id: 'plan-1',
  accountId: 'acc-1',
  concept: 'Portátil',
  totalMinor: 120000,
  currency: 'EUR',
  installments: 12,
  paidInstallments: 2,
  firstDueDate: '2026-01-15',
  frequency: 'monthly',
  createdAt: '2026-01-01T00:00:00.000Z',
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
  nextDate: '2026-12-04',
  createdAt: '2026-01-01T00:00:00.000Z',
};

const planEntry: UpcomingEntry = {
  kind: 'plan',
  key: 'plan-1',
  concept: 'Portátil',
  date: '2026-03-15',
  overdue: false,
  plan,
};

const recurrenceEntry: UpcomingEntry = {
  kind: 'recurrence',
  key: 'rec-1',
  concept: 'Vídeo',
  date: '2026-12-04',
  overdue: false,
  recurrence,
};

describe('upcoming calendar helpers', () => {
  it('toma el importe y el número de la próxima cuota de un plan', () => {
    expect(upcomingEntryAmount(planEntry)).toEqual({ minor: 10000, currency: 'EUR' });
    expect(upcomingEntryMeta(planEntry)).toBe('Cuota 3 de 12');
  });

  it('toma el importe y la frecuencia de una recurrencia', () => {
    expect(upcomingEntryAmount(recurrenceEntry)).toEqual({ minor: 1299, currency: 'EUR' });
    expect(upcomingEntryMeta(recurrenceEntry)).toBe('Mensual');
  });
});
