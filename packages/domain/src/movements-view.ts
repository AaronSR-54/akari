import type { Movement } from './types.js';

/** Sección de un día del listado de movimientos. */
export type MovementDayGroup = {
  /** Clave de negocio del día, en `YYYY-MM-DD`. */
  date: string;
  movements: Movement[];
};

/**
 * Agrupa los movimientos por su fecha de negocio sin depender del reloj ni del
 * locale. Conserva el orden de entrada: las secciones aparecen en el orden en
 * que se ve cada fecha por primera vez y las filas dentro de cada sección
 * mantienen su orden relativo.
 */
export function groupMovementsByDay(movements: Movement[]): MovementDayGroup[] {
  const groups = new Map<string, Movement[]>();
  for (const movement of movements) {
    const rows = groups.get(movement.date);
    if (rows) {
      rows.push(movement);
    } else {
      groups.set(movement.date, [movement]);
    }
  }
  return [...groups.entries()].map(([date, rows]) => ({ date, movements: rows }));
}
