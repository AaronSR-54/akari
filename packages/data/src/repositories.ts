import {
  defaultSettings,
  toStorageError,
  type Account,
  type Contact,
  type PlannedMovement,
  type Settings,
} from '@akari/domain';
import Dexie from 'dexie';
import { SCHEMA_VERSION, type AkariDB } from './db.js';
import { createCodec, type DataCodec } from './crypto/codec.js';
import type { SealedEntity, SealedRow } from './crypto/sealed.js';
import type { DataTable } from './tables.js';

export async function runStorage<T>(operation: () => Promise<T>): Promise<T> {
  try {
    return await operation();
  } catch (error) {
    if (process.env.AKARI_DEBUG_STORAGE) console.error('[storage]', error);
    throw toStorageError(error);
  }
}

export function wrapRepository<T extends object>(target: T): T {
  const wrapped = {} as Record<string, unknown>;
  for (const key of Object.keys(target) as Array<keyof T & string>) {
    const value = target[key];
    wrapped[key] =
      typeof value === 'function'
        ? (...args: unknown[]) =>
            runStorage(() => Promise.resolve((value as (...a: unknown[]) => unknown)(...args)))
        : value;
  }
  return wrapped as T;
}

export function createRepositories(db: AkariDB, codec: DataCodec = createCodec()) {
  const openOne = async <T extends { id: string }>(
    table: DataTable,
    row: T | undefined,
  ): Promise<T | undefined> => {
    if (!row) return undefined;
    const opening = codec.open<T>(table, row as unknown as SealedRow | T);
    // Dentro de una transacción de Dexie el descifrado debe mantenerla viva;
    // en claro no hay trabajo criptográfico que esperar.
    return codec.mode === 'unlocked' ? Dexie.waitFor(opening) : opening;
  };

  const openAll = async <T extends { id: string }>(
    table: DataTable,
    rows: T[],
  ): Promise<T[]> => {
    // Secuencial: dentro de una transacción de Dexie, varios waitFor
    // concurrentes pueden dejar la transacción esperando para siempre.
    const opened: T[] = [];
    for (const row of rows) {
      const entity = await openOne(table, row);
      if (entity) opened.push(entity);
    }
    return opened;
  };

  const sealRow = async <T extends { id: string }>(
    table: DataTable,
    entity: T,
  ): Promise<T> => {
    const sealing = codec.seal(table, entity as SealedEntity);
    return (await (codec.mode === 'unlocked' ? Dexie.waitFor(sealing) : sealing)) as unknown as T;
  };

  const accounts = {
    list: async (): Promise<Account[]> =>
      (await openAll('accounts', await db.accounts.toArray())).sort((a, b) =>
        a.createdAt.localeCompare(b.createdAt),
      ),
    get: async (id: string) => openOne('accounts', await db.accounts.get(id)),
    put: async (account: Account) => {
      await db.accounts.put(await sealRow('accounts', account));
    },
    delete: async (id: string) => {
      await db.accounts.delete(id);
    },
  };

  const movements = {
    list: async () => openAll('movements', await db.movements.orderBy('date').reverse().toArray()),
    listByAccount: async (accountId: string) =>
      openAll(
        'movements',
        await db.movements
          .where('[accountId+date]')
          .between([accountId, Dexie.minKey], [accountId, Dexie.maxKey])
          .reverse()
          .toArray(),
      ),
    listRecurrenceLinked: async () =>
      (
        await openAll(
          'movements',
          await db.movements.where('recurrenceId').above('').toArray(),
        )
      ).sort(
        (a, b) =>
          b.date.localeCompare(a.date) ||
          a.createdAt.localeCompare(b.createdAt) ||
          a.id.localeCompare(b.id),
      ),
    get: async (id: string) => openOne('movements', await db.movements.get(id)),
    put: async (movement: Parameters<typeof db.movements.put>[0]) => {
      await db.movements.put(await sealRow('movements', movement));
    },
    delete: async (id: string) => {
      await db.movements.delete(id);
    },
  };

  const plannedMovements = {
    list: async (): Promise<PlannedMovement[]> =>
      openAll('plannedMovements', await db.plannedMovements.orderBy('date').toArray()),
    listByAccount: async (accountId: string) =>
      openAll(
        'plannedMovements',
        await db.plannedMovements.where('accountId').equals(accountId).toArray(),
      ),
    get: async (id: string) => openOne('plannedMovements', await db.plannedMovements.get(id)),
    put: async (planned: PlannedMovement) => {
      await db.plannedMovements.put(await sealRow('plannedMovements', planned));
    },
    delete: async (id: string) => {
      await db.plannedMovements.delete(id);
    },
  };

  const recurrences = {
    list: async () => openAll('recurrences', await db.recurrences.toArray()),
    get: async (id: string) => openOne('recurrences', await db.recurrences.get(id)),
    put: async (recurrence: Parameters<typeof db.recurrences.put>[0]) => {
      await db.recurrences.put(await sealRow('recurrences', recurrence));
    },
    delete: async (id: string) => {
      await db.recurrences.delete(id);
    },
  };

  const installments = {
    list: async () => openAll('installments', await db.installments.toArray()),
    listByAccount: async (accountId: string) =>
      openAll('installments', await db.installments.where('accountId').equals(accountId).toArray()),
    get: async (id: string) => openOne('installments', await db.installments.get(id)),
    put: async (plan: Parameters<typeof db.installments.put>[0]) => {
      await db.installments.put(await sealRow('installments', plan));
    },
    delete: async (id: string) => {
      await db.installments.delete(id);
    },
  };

  const groups = {
    list: async () =>
      (await openAll('groups', await db.groups.toArray())).sort((a, b) =>
        a.createdAt.localeCompare(b.createdAt),
      ),
    get: async (id: string) => openOne('groups', await db.groups.get(id)),
    put: async (group: Parameters<typeof db.groups.put>[0]) => {
      await db.groups.put(await sealRow('groups', group));
    },
    delete: async (id: string) => {
      await db.groups.delete(id);
    },
  };

  const groupExpenses = {
    list: async () =>
      openAll('groupExpenses', await db.groupExpenses.orderBy('date').reverse().toArray()),
    listByGroup: async (groupId: string) =>
      openAll(
        'groupExpenses',
        await db.groupExpenses
          .where('[groupId+date]')
          .between([groupId, Dexie.minKey], [groupId, Dexie.maxKey])
          .reverse()
          .toArray(),
      ),
    get: async (id: string) => openOne('groupExpenses', await db.groupExpenses.get(id)),
    put: async (expense: Parameters<typeof db.groupExpenses.put>[0]) => {
      await db.groupExpenses.put(await sealRow('groupExpenses', expense));
    },
    delete: async (id: string) => {
      await db.groupExpenses.delete(id);
    },
  };

  const transfers = {
    list: async () => openAll('transfers', await db.transfers.toArray()),
    listByGroup: async (groupId: string) =>
      openAll('transfers', await db.transfers.where('groupId').equals(groupId).toArray()),
    put: async (transfer: Parameters<typeof db.transfers.put>[0]) => {
      await db.transfers.put(await sealRow('transfers', transfer));
    },
    delete: async (id: string) => {
      await db.transfers.delete(id);
    },
  };

  const categoryBudgets = {
    list: async () =>
      (await openAll('categoryBudgets', await db.categoryBudgets.toArray())).sort((a, b) =>
        a.createdAt.localeCompare(b.createdAt),
      ),
    get: async (id: string) => openOne('categoryBudgets', await db.categoryBudgets.get(id)),
    put: async (budget: Parameters<typeof db.categoryBudgets.put>[0]) => {
      await db.categoryBudgets.put(await sealRow('categoryBudgets', budget));
    },
    delete: async (id: string) => {
      await db.categoryBudgets.delete(id);
    },
  };

  const categories = {
    list: async () =>
      (await openAll('categories', await db.categories.toArray())).sort((a, b) =>
        a.createdAt.localeCompare(b.createdAt),
      ),
    get: async (id: string) => openOne('categories', await db.categories.get(id)),
    put: async (category: Parameters<typeof db.categories.put>[0]) => {
      await db.categories.put(await sealRow('categories', category));
    },
    delete: async (id: string) => {
      await db.categories.delete(id);
    },
  };

  const contacts = {
    list: async (): Promise<Contact[]> =>
      (await openAll('contacts', await db.contacts.toArray())).sort((a, b) =>
        a.name.localeCompare(b.name, 'es'),
      ),
    get: async (id: string): Promise<Contact | undefined> =>
      openOne('contacts', await db.contacts.get(id)),
    put: async (contact: Contact) => {
      await db.contacts.put(await sealRow('contacts', contact));
    },
    delete: async (id: string) => {
      await db.contacts.delete(id);
    },
  };

  const settings = {
    get: async (): Promise<Settings> => {
      const stored = await openOne('settings', await db.settings.get('app'));
      return { ...defaultSettings, ...stored, id: 'app' };
    },
    update: async (patch: Partial<Settings>): Promise<Settings> => {
      const current = await settings.get();
      const next: Settings = { ...current, ...patch, id: 'app' };
      await db.settings.put(await sealRow('settings', next));
      return next;
    },
  };

  return {
    accounts: wrapRepository(accounts),
    movements: wrapRepository(movements),
    plannedMovements: wrapRepository(plannedMovements),
    recurrences: wrapRepository(recurrences),
    installments: wrapRepository(installments),
    groups: wrapRepository(groups),
    groupExpenses: wrapRepository(groupExpenses),
    transfers: wrapRepository(transfers),
    settings: wrapRepository(settings),
    categoryBudgets: wrapRepository(categoryBudgets),
    categories: wrapRepository(categories),
    contacts: wrapRepository(contacts),
    transaction: <T>(work: () => Promise<T>) => db.transaction('rw', db.tables, work),
  };
}

export type AkariRepositories = ReturnType<typeof createRepositories>;

export { SCHEMA_VERSION };
