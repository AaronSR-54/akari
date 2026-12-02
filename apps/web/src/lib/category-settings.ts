import type { Category, CategoryBudget, Movement } from '@akari/domain';

/** Cuántos movimientos y límites usan una categoría (comparación sin mayúsculas). */
export function categoryUsage(
  category: Pick<Category, 'name'>,
  movements: Movement[],
  budgets: CategoryBudget[],
): { movements: number; budgets: number } {
  const key = category.name.trim().toLocaleLowerCase('es');
  return {
    movements: movements.filter(
      (movement) => movement.category.trim().toLocaleLowerCase('es') === key,
    ).length,
    budgets: budgets.filter((budget) => budget.category.trim().toLocaleLowerCase('es') === key)
      .length,
  };
}
