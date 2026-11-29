import { categoryColorVar } from './categories.js';
import { cn } from './cn.js';

/** Punto de color de una categoría, para listas, tablas y selectores. */
export function CategoryDot({
  color,
  className,
}: {
  color?: string | null;
  className?: string;
}) {
  const token = categoryColorVar(color) ?? '--color-border-strong';
  return (
    <span
      aria-hidden="true"
      className={cn('inline-block h-2 w-2 shrink-0 rounded-full align-middle', className)}
      style={{ backgroundColor: `var(${token})` }}
    />
  );
}
