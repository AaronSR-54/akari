import { defaultCategories, defaultSettings, normalizeBankId } from '@akari/domain';
import type { AkariDB } from './db.js';
import { SCHEMA_VERSION } from './db.js';

export type BackupWarning = {
  encrypted: false;
  message: string;
};

export type AkariBackup = {
  app: 'akari';
  schemaVersion: number;
  exportedAt: string;
  warning: BackupWarning;
  data: {
    accounts: unknown[];
    movements: unknown[];
    plannedMovements: unknown[];
    recurrences: unknown[];
    installments: unknown[];
    categoryBudgets: unknown[];
    categories: unknown[];
    groups: unknown[];
    groupExpenses: unknown[];
    transfers: unknown[];
    settings: unknown[];
  };
};

const TABLE_NAMES = [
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
  'settings',
] as const;

type TableName = (typeof TABLE_NAMES)[number];

const WARNING: BackupWarning = {
  encrypted: false,
  message:
    'Esta copia NO está cifrada. Cualquier persona con acceso al archivo puede leer tus datos. El cifrado de la base local llegará en una fase posterior.',
};

export async function exportBackup(db: AkariDB): Promise<AkariBackup> {
  const data = {} as AkariBackup['data'];
  for (const name of TABLE_NAMES) {
    data[name] = await db.table(name).toArray();
  }
  return {
    app: 'akari',
    schemaVersion: SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    warning: WARNING,
    data,
  };
}

export function backupToJson(backup: AkariBackup): string {
  return `${JSON.stringify(backup, null, 2)}\n`;
}

export function validateBackup(input: unknown): AkariBackup {
  if (!input || typeof input !== 'object') {
    throw new Error('La copia no contiene un objeto de datos válido');
  }
  const candidate = input as Partial<AkariBackup>;
  if (candidate.app !== 'akari') {
    throw new Error('El archivo no pertenece a akari');
  }
  if (
    typeof candidate.schemaVersion !== 'number' ||
    candidate.schemaVersion < 1 ||
    candidate.schemaVersion > SCHEMA_VERSION
  ) {
    throw new Error(
      `La versión del esquema (${String(candidate.schemaVersion)}) no es compatible con esta app (${SCHEMA_VERSION})`,
    );
  }
  if (!candidate.data || typeof candidate.data !== 'object') {
    throw new Error('La copia no contiene datos');
  }
  const data = candidate.data as AkariBackup['data'];
  // Las copias anteriores a la v7 no incluyen partidas previstas.
  if (!Array.isArray(data.plannedMovements)) data.plannedMovements = [];
  // Las copias anteriores a la v5 no incluyen límites; se importan sin ellos.
  if (!Array.isArray(data.categoryBudgets)) data.categoryBudgets = [];
  // Las copias anteriores a la v6 no incluyen el catálogo; se reconstruye al leer.
  if (!Array.isArray(data.categories)) data.categories = [];
  for (const name of TABLE_NAMES) {
    if (!Array.isArray(data[name])) {
      throw new Error(`La sección "${name}" de la copia no es válida`);
    }
  }
  const accounts = data.accounts.map((row) => {
    if (!row || typeof row !== 'object') return row;
    const account = row as Record<string, unknown>;
    if (account.bankId === undefined || account.bankId === null) return row;
    return { ...account, bankId: normalizeBankId(account.bankId) };
  });
  return { ...candidate, data: { ...data, accounts } } as AkariBackup;
}

export async function importBackup(db: AkariDB, input: unknown): Promise<{ imported: number }> {
  const backup = validateBackup(input);
  let imported = 0;
  await db.transaction('rw', db.tables, async () => {
    for (const name of TABLE_NAMES) {
      const table = db.table(name);
      await table.clear();
      const rows = (backup.data as Record<string, unknown[]>)[name] ?? [];
      if (rows.length > 0) {
        await table.bulkPut(rows);
        imported += rows.length;
      }
    }
  });
  const settings = await db.settings.get('app');
  if (!settings) {
    await db.settings.put(defaultSettings);
  }
  // Una copia anterior a la v6 llega sin catálogo: se repone el de fábrica.
  if ((await db.categories.count()) === 0) {
    await db.categories.bulkPut(defaultCategories);
  }
  // La copia sustituye el contenido local: el estado de sincronización anterior
  // ya no describe estas filas y se reconstruye al conectar una cuenta.
  await db.syncState.clear();
  await db.syncMeta.delete('lastSyncedAt');
  return { imported };
}

export async function clearDatabase(db: AkariDB): Promise<void> {
  await db.transaction('rw', db.tables, async () => {
    for (const name of TABLE_NAMES) {
      await db.table(name).clear();
    }
    await db.syncState.clear();
  });
}

export const backupTables = TABLE_NAMES;
export type { TableName };
