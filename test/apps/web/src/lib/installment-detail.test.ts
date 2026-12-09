import { describe, expect, it } from 'vitest';
import type { InstallmentPlan } from '@akari/domain';
import { buildInstallmentDetailView } from '@web/lib/installment-detail';

const plan: InstallmentPlan = {
  id: 'plan-1',
  accountId: 'acc-1',
  concept: 'Compra',
  totalMinor: 30000,
  currency: 'EUR',
  installments: 3,
  paidInstallments: 1,
  firstDueDate: '2026-10-10',
  frequency: 'monthly',
  createdAt: '2026-10-01',
};

describe('buildInstallmentDetailView', () => {
  it('calcula progreso, próxima cuota, estado y calendario', () => {
    const view = buildInstallmentDetailView({ plan, today: '2026-11-29' });

    expect(view.progress).toMatchObject({ paid: 1, total: 3 });
    expect(view.next).toMatchObject({ number: 2, amountMinor: 10000, dueDate: '2026-11-10' });
    expect(view.amounts).toEqual([10000, 10000, 10000]);
    expect(view.lastDueDate).toBe('2026-12-10');
    expect(view.heroAmount).toBe(10000);
    expect(view.status).toBe('overdue');
    expect(view.entries).toHaveLength(3);
  });

  it('marca como completado un plan sin cuotas pendientes', () => {
    const view = buildInstallmentDetailView({
      plan: { ...plan, paidInstallments: 3 },
      today: '2026-11-29',
    });

    expect(view.next).toBeNull();
    expect(view.status).toBe('completed');
    expect(view.heroAmount).toBe(10000);
  });

  it('excluye las cuotas futuras de un plan finalizado', () => {
    const view = buildInstallmentDetailView({
      plan: { ...plan, finishedAt: '2026-11-01' },
      today: '2026-11-29',
    });

    expect(view.status).toBe('finished');
    expect(view.entries.every((entry) => entry.status === 'paid')).toBe(true);
  });
});
