import type { Movement } from '@akari/domain';

export type MovementTypeFilter = 'all' | 'expense' | 'income' | 'subscriptions';

export type MovementFilters = {
  query: string;
  type: MovementTypeFilter;
  period: { start?: string; end?: string };
  category: string;
  accountId: string;
};

/** Filtra y ordena la lista de movimientos de la pantalla. */
export function filterMovements(movements: Movement[], filters: MovementFilters): Movement[] {
  const normalized = filters.query.trim().toLowerCase();
  return movements
    .filter((movement) => {
      if (normalized && !movement.concept.toLowerCase().includes(normalized)) return false;
      if (filters.type === 'expense' && movement.type !== 'expense') return false;
      if (filters.type === 'income' && movement.type !== 'income') return false;
      if (filters.type === 'subscriptions' && movement.category !== 'Suscripciones') return false;
      if (filters.period.start && movement.date < filters.period.start) return false;
      if (filters.period.end && movement.date > filters.period.end) return false;
      if (filters.category !== 'all' && movement.category !== filters.category) return false;
      if (filters.accountId && movement.accountId !== filters.accountId) return false;
      return true;
    })
    .sort((a, b) => b.date.localeCompare(a.date));
}
