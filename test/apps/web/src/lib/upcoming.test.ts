import { describe, expect, it } from 'vitest';
import type { InstallmentPlan, Recurrence } from '@akari/domain';
import {
  buildUpcomingEntries,
  buildUpcomingMonthEntries,
  nextProgressMode,
  planProgressLabel,
  upcomingCountLabel,
} from '@web/lib/upcoming';

const TODAY = '2026-11-29';

function plan(overrides: Partial<InstallmentPlan> = {}): InstallmentPlan {
  return {
    id: 'plan-1',
    accountId: 'acc-1',
    concept: 'Compra',
    totalMinor: 3000,
    currency: 'EUR',
    installments: 3,
    paidInstallments: 0,
    firstDueDate: '2026-12-10',
    frequency: 'monthly',
    createdAt: '2026-01-01',
    ...overrides,
  };
}

function recurrence(overrides: Partial<Recurrence> = {}): Recurrence {
  return {
    id: 'rec-1',
    accountId: 'acc-1',
    type: 'expense',
    amountMinor: 1000,
    currency: 'EUR',
    concept: 'Suscripción',
    category: 'Ocio',
    frequency: 'monthly',
    nextDate: '2026-12-01',
    createdAt: '2026-01-01',
    ...overrides,
  };
}

describe('progreso de un plan', () => {
  it('alterna entre fracción, cuotas restantes e importe', () => {
    expect(nextProgressMode('fraction')).toBe('remaining');
    expect(nextProgressMode('remaining')).toBe('amount');
    expect(nextProgressMode('amount')).toBe('fraction');
  });

  it('describe el progreso en los tres modos', () => {
    const oneLeft = plan({ totalMinor: 3000, installments: 3, paidInstallments: 2 });
    expect(planProgressLabel(oneLeft, 'fraction')).toBe('2 de 3');
    expect(planProgressLabel(oneLeft, 'remaining')).toBe('Queda 1 cuota');
    expect(planProgressLabel(oneLeft, 'amount')).toContain('de');

    const manyLeft = plan({ paidInstallments: 0 });
    expect(planProgressLabel(manyLeft, 'remaining')).toBe('Quedan 3 cuotas');
  });
});

describe('buildUpcomingEntries', () => {
  it('deja fuera lo finalizado, lo pausado y los ingresos', () => {
    const result = buildUpcomingEntries(
      [plan({ id: 'active' }), plan({ id: 'done', paidInstallments: 3 }), plan({ id: 'closed', finishedAt: '2026-11-01' })],
      [
        recurrence({ id: 'expense' }),
        recurrence({ id: 'paused', paused: true }),
        recurrence({ id: 'income', type: 'income' }),
      ],
      TODAY,
    );

    expect(result.entries.map((entry) => entry.key)).toEqual(['recurrence-expense', 'plan-active']);
    expect(result.totalActive).toBe(2);
    expect(result.hasRecurrences).toBe(true);
  });

  it('coloca primero los atrasados y después ordena por fecha y concepto', () => {
    const result = buildUpcomingEntries(
      [plan({ id: 'later', firstDueDate: '2026-12-20' }), plan({ id: 'overdue', firstDueDate: '2026-11-01' })],
      [recurrence({ id: 'soon', nextDate: '2026-12-01' })],
      TODAY,
    );

    expect(result.entries.map((entry) => entry.key)).toEqual([
      'plan-overdue',
      'recurrence-soon',
      'plan-later',
    ]);
    expect(result.entries[0]?.overdue).toBe(true);
  });

  it('devuelve una lista vacía sin planes ni recurrencias activas', () => {
    const result = buildUpcomingEntries([], [], TODAY);
    expect(result).toEqual({ entries: [], totalActive: 0, hasRecurrences: false });
  });
});

describe('upcomingCountLabel', () => {
  it('distingue singular, plural y lista recortada', () => {
    expect(upcomingCountLabel(1, 1, false)).toBe('1 plan activo');
    expect(upcomingCountLabel(3, 3, false)).toBe('3 planes activos');
    expect(upcomingCountLabel(2, 2, true)).toBe('2 pagos activos');
    expect(upcomingCountLabel(8, 3, true)).toBe('3 de 8 pagos activos');
    expect(upcomingCountLabel(8, 3, true, false)).toBe('8 pagos activos');
  });
});

describe('buildUpcomingMonthEntries', () => {
  it('proyecta recurrencias y cuotas dentro del mes visible', () => {
    const entries = buildUpcomingMonthEntries(
      [plan({ firstDueDate: '2026-11-30' })],
      [
        recurrence({ id: 'monthly', nextDate: '2026-11-15' }),
        recurrence({ id: 'income', type: 'income' }),
      ],
      '2026-11',
      TODAY,
    );

    expect(entries.map((entry) => entry.date)).toEqual(['2026-11-15', '2026-11-30']);
    expect(entries.map((entry) => entry.status)).toEqual(['overdue', 'pending']);
    expect(entries.map((entry) => entry.concept)).toEqual(['Suscripción', 'Compra']);
  });

  it('avanza las recurrencias hasta el mes pedido', () => {
    const entries = buildUpcomingMonthEntries(
      [],
      [recurrence({ nextDate: '2026-11-15' })],
      '2027-01',
      TODAY,
    );

    expect(entries.map((entry) => entry.date)).toEqual(['2027-01-15']);
    expect(entries[0]?.status).toBe('pending');
  });
});
