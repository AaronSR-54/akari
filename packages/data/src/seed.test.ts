import { describe, expect, it } from 'vitest';
import { nextInstallment } from '@akari/domain';
import { demoInstallments, demoPlannedMovements } from './seed.js';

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
});

describe('demoPlannedMovements', () => {
  it('crea una partida de gasto y otra de ingreso en el mes actual', () => {
    const today = new Date('2026-11-15T12:00:00');
    const planned = demoPlannedMovements(today);
    expect(planned).toHaveLength(2);
    expect(planned.map((item) => item.type)).toEqual(['expense', 'income']);
    expect(planned.every((item) => item.date.startsWith('2026-11'))).toBe(true);
    expect(planned.every((item) => item.amountMinor > 0)).toBe(true);
  });
});
