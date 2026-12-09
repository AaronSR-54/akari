export const SYNC_TABLES = [
  'accounts',
  'movements',
  'plannedMovements',
  'recurrences',
  'installments',
  'categoryBudgets',
  'categories',
  'groups',
  'groupExpenses',
  'transfers',
] as const;

export type SyncTable = (typeof SYNC_TABLES)[number];

/** Nombre de la tabla en PostgreSQL. */
export const REMOTE_TABLE: Record<SyncTable, string> = {
  accounts: 'accounts',
  movements: 'movements',
  plannedMovements: 'planned_movements',
  recurrences: 'recurrences',
  installments: 'installment_plans',
  categoryBudgets: 'category_budgets',
  categories: 'categories',
  groups: 'groups',
  groupExpenses: 'group_expenses',
  transfers: 'transfers',
};

/** Marca local de una entidad respecto a la nube. */
export type SyncStateRow = {
  key: string;
  table: SyncTable;
  entityId: string;
  updatedAt: string;
  deletedAt?: string | null;
  dirty: 0 | 1;
};

export type SyncMetaRow = {
  key: string;
  value: string;
};

export type CloudRow = {
  id: string;
  updated_at?: string;
  deleted_at?: string | null;
  user_id?: string;
} & Record<string, unknown>;

export type CloudGateway = {
  fetchAll(table: SyncTable): Promise<CloudRow[]>;
  upsert(table: SyncTable, row: Record<string, unknown>): Promise<CloudRow>;
  softDelete(table: SyncTable, id: string): Promise<CloudRow | null>;
  /** Borrado definitivo y acotado al propietario; se usa para limpiar la demo. */
  deleteRows(table: SyncTable, ids: string[]): Promise<number>;
};

export type SyncResult = {
  pushed: number;
  pulled: number;
  removed: number;
  pending: number;
};
