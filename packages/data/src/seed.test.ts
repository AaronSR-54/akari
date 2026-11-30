import { describe, expect, it } from 'vitest';
import { nextInstallment } from '@akari/domain';
import { demoInstallments } from './seed.js';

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
