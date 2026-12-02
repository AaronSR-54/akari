import { describe, expect, it } from 'vitest';
import type { Movement } from '@akari/domain';
import { compactAmount, movementDayBadges } from '@web/lib/movement-detail';

function movement(overrides: Partial<Movement>): Movement {
  return {
    id: 'mov',
    accountId: 'acc-1',
    type: 'expense',
    amountMinor: 1200,
    currency: 'EUR',
    date: '2026-11-05',
    concept: 'Movimiento',
    category: 'Otros',
    createdAt: '2026-11-05T00:00:00.000Z',
    ...overrides,
  };
}

describe('compactAmount', () => {
  it('omite los céntimos nulos y conserva la divisa', () => {
    expect(compactAmount(1200, 'EUR')).toContain('12');
    expect(compactAmount(1200, 'EUR')).not.toContain(',00');
    expect(compactAmount(1250, 'EUR')).toContain('12,50');
  });
});

describe('movementDayBadges', () => {
  it('agrupa por día, calcula el neto y conserva el detalle', () => {
    const badges = movementDayBadges('acc-1', [
      movement({ id: 'a', amountMinor: 1200 }),
      movement({
        id: 'b',
        type: 'income',
        amountMinor: 5000,
        concept: 'Nómina',
      }),
      movement({ id: 'other-account', accountId: 'acc-2' }),
    ]);

    expect(Object.keys(badges)).toEqual(['2026-11-05']);
    expect(badges['2026-11-05']?.tone).toBe('positive');
    expect(badges['2026-11-05']?.label).toContain('38');
    expect(badges['2026-11-05']?.details?.map((item) => item.id)).toEqual(['a', 'b']);
  });

  it('marca en acento los días con neto negativo', () => {
    const badges = movementDayBadges('acc-1', [movement({ amountMinor: 1200 })]);
    expect(badges['2026-11-05']?.tone).toBe('accent');
  });

  it('ignora los movimientos de otras cuentas', () => {
    const badges = movementDayBadges('acc-1', [
      movement({ id: 'other', accountId: 'acc-2' }),
    ]);
    expect(badges).toEqual({});
  });
});
