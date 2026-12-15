import { describe, expect, it } from 'vitest';
import type { Overview } from '@akari/domain';
import { buildDashboardMonthView, greeting, plural } from '@web/lib/dashboard';

describe('greeting', () => {
  it('saluda según la hora', () => {
    expect(greeting(new Date('2026-11-29T08:00:00'))).toBe('Buenos días');
    expect(greeting(new Date('2026-11-29T14:00:00'))).toBe('Buenas tardes');
    expect(greeting(new Date('2026-11-29T22:00:00'))).toBe('Buenas noches');
  });
});

describe('plural', () => {
  it('concuerda singular y plural', () => {
    expect(plural(1, 'movimiento', 'movimientos')).toBe('1 movimiento');
    expect(plural(2, 'movimiento', 'movimientos')).toBe('2 movimientos');
  });
});

describe('buildDashboardMonthView', () => {
  it('prepara los días, la apertura y la estimación', () => {
    const overview = {
      accounts: [{ currency: 'EUR' }],
      projections: [{ currency: 'EUR', minor: 250000 }],
      totalBalances: [{ currency: 'EUR', minor: 180000 }],
      month: {
        openingDate: '2026-10-31',
        openingBalanceMinor: 100000,
        days: [
          {
            date: '2026-11-05',
            balanceMinor: 98000,
            count: 1,
            movements: [
              {
                id: 'mov-1',
                type: 'expense',
                amountMinor: 2000,
                currency: 'EUR',
                concept: 'Cena',
              },
            ],
          },
        ],
      },
    } as unknown as Overview;

    const view = buildDashboardMonthView({ overview, currency: 'EUR' });

    expect(view.monthDays).toHaveLength(1);
    expect(view.monthDays[0]?.label).toBe('Jueves, 5 de noviembre de 2026');
    expect(view.monthDays[0]?.items[0]?.label).toBe('Cena');
    expect(view.monthDays[0]?.items[0]?.value).toContain('20,00');
    expect(view.openingTotal).toContain('1.000,00');
    expect(view.openingLabel).toBe('Sábado, 31 de octubre de 2026');
    expect(view.estimatedTotalMinor).toBe(250000);
    expect(view.currentTotalMinor).toBe(180000);
  });

  it('deja la estimación vacía si no hay proyección para la divisa', () => {
    const overview = {
      accounts: [],
      projections: [],
      totalBalances: [],
      month: { openingDate: '2026-10-31', openingBalanceMinor: 0, days: [] },
    } as unknown as Overview;

    expect(buildDashboardMonthView({ overview, currency: 'EUR' }).estimatedTotalMinor).toBeUndefined();
  });
});
