import { describe, expect, it } from 'vitest';
import type { CategoryBudget, Movement } from '@akari/domain';
import { categoryUsage } from '@web/lib/category-settings';

const movement = (category: string): Movement => ({
  id: `mov-${category}`,
  accountId: 'acc-1',
  type: 'expense',
  amountMinor: 1000,
  currency: 'EUR',
  date: '2026-11-05',
  concept: 'Movimiento',
  category,
  createdAt: '2026-11-05T00:00:00.000Z',
});

const budget = (category: string): CategoryBudget => ({
  id: `budget-${category}`,
  category,
  amountMinor: 10000,
  currency: 'EUR',
  period: 'monthly',
  createdAt: '2026-11-01T00:00:00.000Z',
  updatedAt: '2026-11-01T00:00:00.000Z',
});

describe('categoryUsage', () => {
  it('cuenta movimientos y límites sin distinguir mayúsculas ni espacios', () => {
    expect(
      categoryUsage({ name: ' Ocio ' }, [movement('ocio'), movement('Ocio'), movement('Casa')], [
        budget('OCIO'),
      ]),
    ).toEqual({ movements: 2, budgets: 1 });
  });

  it('devuelve ceros sin uso', () => {
    expect(categoryUsage({ name: 'Mascotas' }, [], [])).toEqual({ movements: 0, budgets: 0 });
  });
});
