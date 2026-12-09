/** Tablas con datos de la persona que se cifran en reposo. */
export const DATA_TABLES = [
  'accounts',
  'movements',
  'plannedMovements',
  'recurrences',
  'installments',
  'categoryBudgets',
  'categories',
  'contacts',
  'groups',
  'groupExpenses',
  'transfers',
  'settings',
] as const;

export type DataTable = (typeof DATA_TABLES)[number];

/**
 * Campos que permanecen legibles para que Dexie pueda indexar y ordenar.
 * El resto de la entidad se guarda dentro del sobre cifrado.
 */
export const INDEXED_FIELDS: Record<DataTable, readonly string[]> = {
  accounts: [],
  movements: ['accountId', 'date', 'recurrenceId'],
  plannedMovements: ['accountId', 'date'],
  recurrences: [],
  installments: ['accountId'],
  categoryBudgets: [],
  categories: [],
  contacts: [],
  groups: [],
  groupExpenses: ['groupId', 'date'],
  transfers: ['groupId'],
  settings: [],
};

export function isDataTable(value: string): value is DataTable {
  return (DATA_TABLES as readonly string[]).includes(value);
}
