import { describe, expect, it } from 'vitest';
import type { Movement } from '@akari/domain';
import { filterMovements, type MovementFilters } from '@web/lib/movement-filters';

const base: Movement = {
  id: 'mov',
  accountId: 'acc-1',
  type: 'expense',
  amountMinor: 1200,
  currency: 'EUR',
  date: '2026-11-05',
  concept: 'Café',
  category: 'Ocio',
  createdAt: '2026-11-05T00:00:00.000Z',
};

const rows: Movement[] = [
  base,
  { ...base, id: 'income', type: 'income', concept: 'Nómina', category: 'Ingresos', date: '2026-11-06' },
  { ...base, id: 'sub', concept: 'Vídeo', category: 'Suscripciones', date: '2026-11-04' },
  { ...base, id: 'other', accountId: 'acc-2', concept: 'Cine', category: 'Casa', date: '2026-10-30' },
];

const filters: MovementFilters = {
  query: '',
  type: 'all',
  period: {},
  category: 'all',
  accountId: '',
};

describe('filterMovements', () => {
  it('ordena por fecha descendente sin filtros', () => {
    expect(filterMovements(rows, filters).map((row) => row.id)).toEqual([
      'income',
      'mov',
      'sub',
      'other',
    ]);
  });

  it('combina texto, tipo, fechas, categoría y cuenta', () => {
    expect(filterMovements(rows, { ...filters, query: 'café' }).map((row) => row.id)).toEqual([
      'mov',
    ]);
    expect(filterMovements(rows, { ...filters, type: 'income' }).map((row) => row.id)).toEqual([
      'income',
    ]);
    expect(
      filterMovements(rows, { ...filters, type: 'subscriptions' }).map((row) => row.id),
    ).toEqual(['sub']);
    expect(
      filterMovements(rows, { ...filters, period: { start: '2026-11-05', end: '2026-11-06' } }).map(
        (row) => row.id,
      ),
    ).toEqual(['income', 'mov']);
    expect(filterMovements(rows, { ...filters, category: 'Ocio' }).map((row) => row.id)).toEqual([
      'mov',
    ]);
    expect(filterMovements(rows, { ...filters, accountId: 'acc-2' }).map((row) => row.id)).toEqual([
      'other',
    ]);
  });
});
