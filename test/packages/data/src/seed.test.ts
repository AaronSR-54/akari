import { describe, expect, it } from 'vitest';
import { nextInstallment } from '@akari/domain';
import { demoInstallments } from '@data/seed.js';

describe('demoInstallments', () => {
  it('no arranca con cuotas vencidas en la fecha del E2E', () => {
    const today = new Date('2026-11-29T12:00:00');
    const todayKey = '2026-11-29';
    for (const plan of demoInstallments(today)) {
      const next = nextInstallment(plan);
      if (next) {
        expect(next.dueDate > todayKey).toBe(true);
      }
    }
  });

  it('incluye un plan en curso con las cuotas anteriores al alta ya pagadas', () => {
    const today = new Date('2026-11-29T12:00:00');
    const car = demoInstallments(today).find((plan) => plan.id === 'demo-plan-car');

    expect(car).toMatchObject({
      concept: 'Coche',
      installments: 60,
      paidInstallments: 25,
      firstDueDate: '2024-11-20',
    });
    expect(nextInstallment(car!)?.dueDate).toBe('2026-12-20');
  });
});
