import { describe, expect, it } from 'vitest';
import { groupMovementsByDay } from '@domain/movements-view.js';
import type { Movement } from '@domain/types.js';

function movement(id: string, date: string): Movement {
  return {
    id,
    accountId: 'a1',
    type: 'expense',
    amountMinor: 4500,
    currency: 'EUR',
    date,
    concept: id,
    category: 'Ocio',
    createdAt: '2026-11-27T10:00:00.000Z',
  };
}

describe('groupMovementsByDay', () => {
  it('agrupa por fecha de negocio conservando el orden de entrada', () => {
    const groups = groupMovementsByDay([
      movement('m1', '2026-11-27'),
      movement('m2', '2026-11-26'),
      movement('m3', '2026-11-27'),
    ]);

    expect(groups.map((group) => group.date)).toEqual(['2026-11-27', '2026-11-26']);
    expect(groups[0]?.movements.map((item) => item.id)).toEqual(['m1', 'm3']);
    expect(groups[1]?.movements.map((item) => item.id)).toEqual(['m2']);
  });

  it('devuelve un único grupo cuando todas las fechas coinciden', () => {
    const groups = groupMovementsByDay([
      movement('m1', '2026-11-27'),
      movement('m2', '2026-11-27'),
      movement('m3', '2026-11-27'),
    ]);

    expect(groups).toHaveLength(1);
    expect(groups[0]?.date).toBe('2026-11-27');
    expect(groups[0]?.movements).toHaveLength(3);
  });

  it('devuelve una lista vacía sin movimientos', () => {
    expect(groupMovementsByDay([])).toEqual([]);
  });
});
