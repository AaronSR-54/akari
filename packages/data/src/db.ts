import Dexie, { type Table } from 'dexie';
import { defaultCategories } from '@akari/domain';
import type {
  Account,
  Category,
  CategoryBudget,
  Contact,
  Group,
  GroupExpense,
  InstallmentPlan,
  Movement,
  PlannedMovement,
  Recurrence,
  Settings,
  Transfer,
} from '@akari/domain';
import type { SyncMetaRow, SyncStateRow } from './sync/types.js';
import type { VaultRecord } from './crypto/vault.js';

export const SCHEMA_VERSION = 9;

export class AkariDB extends Dexie {
  accounts!: Table<Account, string>;
  movements!: Table<Movement, string>;
  plannedMovements!: Table<PlannedMovement, string>;
  recurrences!: Table<Recurrence, string>;
  installments!: Table<InstallmentPlan, string>;
  categoryBudgets!: Table<CategoryBudget, string>;
  categories!: Table<Category, string>;
  contacts!: Table<Contact, string>;
  groups!: Table<Group, string>;
  groupExpenses!: Table<GroupExpense, string>;
  transfers!: Table<Transfer, string>;
  settings!: Table<Settings, string>;
  syncState!: Table<SyncStateRow, string>;
  syncMeta!: Table<SyncMetaRow, string>;
  vault!: Table<VaultRecord, string>;

  constructor(name = 'akari') {
    super(name);

    this.version(1).stores({
      accounts: 'id, type, includeInTotal, archivedAt',
      movements: 'id, accountId, date, type, category, recurrenceId, installmentPlanId',
      recurrences: 'id, accountId, nextDate',
      installments: 'id, accountId',
      groups: 'id',
      groupExpenses: 'id, groupId, date',
      transfers: 'id, groupId, status',
      settings: 'id',
    });

    this.version(2)
      .stores({
        accounts: 'id, type, includeInTotal, archivedAt',
        movements: 'id, accountId, date, type, category, recurrenceId, installmentPlanId, [accountId+date]',
        recurrences: 'id, accountId, nextDate',
        installments: 'id, accountId',
        groups: 'id',
        groupExpenses: 'id, groupId, date, [groupId+date]',
        transfers: 'id, groupId, status',
        settings: 'id',
      })
      .upgrade(async (transaction) => {
        // v2 normaliza la configuración y añade índices compuestos; no borra datos.
        const settings = await transaction.table<Settings>('settings').get('app');
        if (!settings) return;
        const normalized: Settings = {
          ...settings,
          theme: settings.theme === 'dark' || settings.theme === 'light' ? settings.theme : 'system',
          shellMode: settings.shellMode === 'header' ? 'header' : 'sidebar',
        };
        await transaction.table<Settings>('settings').put(normalized);
      });

    // v3 añade bankId al índice de cuentas y el autor del movimiento; no borra datos.
    this.version(3)
      .stores({
        accounts: 'id, type, bankId, includeInTotal, archivedAt',
        movements: 'id, accountId, date, type, category, recurrenceId, installmentPlanId, [accountId+date]',
        recurrences: 'id, accountId, nextDate',
        installments: 'id, accountId',
        groups: 'id',
        groupExpenses: 'id, groupId, date, [groupId+date]',
        transfers: 'id, groupId, status',
        settings: 'id',
      })
      .upgrade(async (transaction) => {
        // Los movimientos previos a v3 quedan sin atribuir; las cuentas conservan su bankId.
        await transaction
          .table<Movement>('movements')
          .toCollection()
          .modify((movement) => {
            if (movement.memberId === undefined) movement.memberId = null;
          });
      });

    // v4 añade el estado de sincronización con la nube; no toca los datos.
    this.version(4).stores({
      accounts: 'id, type, bankId, includeInTotal, archivedAt',
      movements: 'id, accountId, date, type, category, recurrenceId, installmentPlanId, [accountId+date]',
      recurrences: 'id, accountId, nextDate',
      installments: 'id, accountId',
      groups: 'id',
      groupExpenses: 'id, groupId, date, [groupId+date]',
      transfers: 'id, groupId, status',
      settings: 'id',
      syncState: 'key, table, dirty, updatedAt',
      syncMeta: 'key',
    });

    // v5 añade los límites de gasto por categoría; las tablas previas no cambian.
    this.version(5).stores({
      accounts: 'id, type, bankId, includeInTotal, archivedAt',
      movements: 'id, accountId, date, type, category, recurrenceId, installmentPlanId, [accountId+date]',
      recurrences: 'id, accountId, nextDate',
      installments: 'id, accountId',
      categoryBudgets: 'id, category, currency, period',
      groups: 'id',
      groupExpenses: 'id, groupId, date, [groupId+date]',
      transfers: 'id, groupId, status',
      settings: 'id',
      syncState: 'key, table, dirty, updatedAt',
      syncMeta: 'key',
    });

    // v6 añade el catálogo de categorías; los datos previos no cambian.
    this.version(6)
      .stores({
        accounts: 'id, type, bankId, includeInTotal, archivedAt',
        movements: 'id, accountId, date, type, category, recurrenceId, installmentPlanId, [accountId+date]',
        recurrences: 'id, accountId, nextDate',
        installments: 'id, accountId',
        categoryBudgets: 'id, category, currency, period',
        categories: 'id, name, createdAt',
        groups: 'id',
        groupExpenses: 'id, groupId, date, [groupId+date]',
        transfers: 'id, groupId, status',
        settings: 'id',
        syncState: 'key, table, dirty, updatedAt',
        syncMeta: 'key',
      })
      .upgrade(async (transaction) => {
        // Las instalaciones existentes reciben el catálogo por defecto una sola vez.
        const table = transaction.table<Category>('categories');
        if ((await table.count()) > 0) return;
        for (const category of defaultCategories) {
          await table.put(category);
        }
      });

    // v7 añade la bóveda, deja como índices solo los campos que las consultas
    // siguen necesitando y retira el selector de navegación: el escritorio
    // vuelve siempre a la barra lateral.
    this.version(7)
      .stores({
        accounts: 'id',
        movements: 'id, accountId, date, recurrenceId, [accountId+date]',
        recurrences: 'id',
        installments: 'id, accountId',
        categoryBudgets: 'id',
        categories: 'id',
        groups: 'id',
        groupExpenses: 'id, groupId, date, [groupId+date]',
        transfers: 'id, groupId',
        settings: 'id',
        syncState: 'key, table, dirty, updatedAt',
        syncMeta: 'key',
        vault: 'id',
      })
      .upgrade(async (transaction) => {
        const table = transaction.table<Settings>('settings');
        const settings = await table.get('app');
        if (!settings || settings.shellMode === 'sidebar') return;
        await table.put({ ...settings, shellMode: 'sidebar' });
      });

    // v8 añade la libreta de contactos local; no toca las tablas previas.
    this.version(8).stores({
      accounts: 'id',
      movements: 'id, accountId, date, recurrenceId, [accountId+date]',
      recurrences: 'id',
      installments: 'id, accountId',
      categoryBudgets: 'id',
      categories: 'id',
      contacts: 'id',
      groups: 'id',
      groupExpenses: 'id, groupId, date, [groupId+date]',
      transfers: 'id, groupId',
      settings: 'id',
      syncState: 'key, table, dirty, updatedAt',
      syncMeta: 'key',
      vault: 'id',
    });

    // v9 añade las partidas previstas del planificador; no toca los datos.
    this.version(9).stores({
      accounts: 'id',
      movements: 'id, accountId, date, recurrenceId, [accountId+date]',
      plannedMovements: 'id, accountId, date, type, category',
      recurrences: 'id',
      installments: 'id, accountId',
      categoryBudgets: 'id',
      categories: 'id',
      contacts: 'id',
      groups: 'id',
      groupExpenses: 'id, groupId, date, [groupId+date]',
      transfers: 'id, groupId',
      settings: 'id',
      syncState: 'key, table, dirty, updatedAt',
      syncMeta: 'key',
      vault: 'id',
    });
  }
}

export function openDatabase(name = 'akari'): AkariDB {
  return new AkariDB(name);
}
