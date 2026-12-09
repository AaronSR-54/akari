import { defaultCategories, defaultSettings, normalizeBankId } from '@akari/domain';
import type { AkariDB } from './db.js';
import { SCHEMA_VERSION } from './db.js';
import { createCodec, type DataCodec } from './crypto/codec.js';
import {
  base64ToBytes,
  bytesToBase64,
  fromUtf8,
  randomBytes,
  utf8,
} from './crypto/encoding.js';
import { VaultError } from './crypto/errors.js';
import {
  assertPasscode,
  derivePasscodeKey,
  IV_BYTES,
  PBKDF2_ITERATIONS,
  SALT_BYTES,
} from './crypto/keys.js';
import type { KeyDerivation } from './crypto/vault.js';
import { DATA_TABLES, type DataTable } from './tables.js';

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
    contacts: unknown[];
    groups: unknown[];
    groupExpenses: unknown[];
    transfers: unknown[];
    settings: unknown[];
  };
};

export const ENCRYPTED_BACKUP_FORMAT = 'akari-backup-v1';

export type EncryptedBackup = {
  app: 'akari';
  format: typeof ENCRYPTED_BACKUP_FORMAT;
  schemaVersion: number;
  exportedAt: string;
  kdf: KeyDerivation;
  iv: string;
  ciphertext: string;
};

const TABLE_NAMES = DATA_TABLES;

type TableName = DataTable;

const WARNING: BackupWarning = {
  encrypted: false,
  message:
    'Esta copia NO está cifrada. Cualquier persona con acceso al archivo puede leer tus datos.',
};

const BACKUP_AAD = 'akari:backup:v1';

function subtle(): SubtleCrypto {
  if (!globalThis.crypto?.subtle) {
    throw new VaultError('invalid-backup', 'Este navegador no permite cifrar la copia');
  }
  return globalThis.crypto.subtle;
}

export async function exportBackup(
  db: AkariDB,
  codec: DataCodec = createCodec(),
): Promise<AkariBackup> {
  const data = {} as AkariBackup['data'];
  for (const name of TABLE_NAMES) {
    const rows = (await db.table(name).toArray()) as Array<{ id: string }>;
    data[name] = await Promise.all(rows.map((row) => codec.open(name, row)));
  }
  return {
    app: 'akari',
    schemaVersion: SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    warning: WARNING,
    data,
  };
}

export function backupToJson(backup: AkariBackup | EncryptedBackup): string {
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
  // Las copias anteriores a la v8 no incluyen contactos.
  if (!Array.isArray(data.contacts)) data.contacts = [];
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

export function isEncryptedBackup(input: unknown): input is EncryptedBackup {
  if (!input || typeof input !== 'object') return false;
  const candidate = input as Partial<EncryptedBackup>;
  return (
    candidate.app === 'akari' &&
    candidate.format === ENCRYPTED_BACKUP_FORMAT &&
    typeof candidate.kdf?.salt === 'string' &&
    typeof candidate.iv === 'string' &&
    typeof candidate.ciphertext === 'string'
  );
}

export async function encryptBackup(
  backup: AkariBackup,
  passcode: string,
  options: { iterations?: number } = {},
): Promise<EncryptedBackup> {
  assertPasscode(passcode);
  const iterations = options.iterations ?? PBKDF2_ITERATIONS;
  const salt = randomBytes(SALT_BYTES);
  const key = await derivePasscodeKey(passcode, salt, iterations);
  const iv = randomBytes(IV_BYTES);
  const ciphertext = await subtle().encrypt(
    { name: 'AES-GCM', iv, additionalData: utf8(BACKUP_AAD) },
    key,
    utf8(JSON.stringify(backup)),
  );
  return {
    app: 'akari',
    format: ENCRYPTED_BACKUP_FORMAT,
    schemaVersion: backup.schemaVersion,
    exportedAt: backup.exportedAt,
    kdf: {
      name: 'PBKDF2',
      hash: 'SHA-256',
      iterations,
      salt: bytesToBase64(salt),
    },
    iv: bytesToBase64(iv),
    ciphertext: bytesToBase64(new Uint8Array(ciphertext)),
  };
}

export async function decryptBackup(input: unknown, passcode: string): Promise<AkariBackup> {
  if (!isEncryptedBackup(input)) {
    throw new VaultError('invalid-backup', 'La copia no tiene el formato cifrado de akari');
  }
  const key = await derivePasscodeKey(
    passcode,
    base64ToBytes(input.kdf.salt),
    input.kdf.iterations,
  );
  let plaintext: ArrayBuffer;
  try {
    plaintext = await subtle().decrypt(
      { name: 'AES-GCM', iv: base64ToBytes(input.iv), additionalData: utf8(BACKUP_AAD) },
      key,
      base64ToBytes(input.ciphertext),
    );
  } catch {
    throw new VaultError(
      'invalid-backup',
      'No se ha podido descifrar la copia: contraseña incorrecta o archivo dañado',
    );
  }
  try {
    return validateBackup(JSON.parse(fromUtf8(new Uint8Array(plaintext))));
  } catch (error) {
    if (error instanceof VaultError) throw error;
    throw new VaultError('invalid-backup', 'La copia descifrada no es válida');
  }
}

export async function importBackup(
  db: AkariDB,
  input: unknown,
  codec: DataCodec = createCodec(),
): Promise<{ imported: number }> {
  const backup = validateBackup(input);
  const sealed = {} as Record<TableName, Array<{ id: string }>>;
  for (const name of TABLE_NAMES) {
    const rows = (backup.data as Record<string, Array<{ id: string }>>)[name] ?? [];
    sealed[name] = await Promise.all(rows.map((row) => codec.seal(name, row)));
  }
  let imported = 0;
  await db.transaction('rw', db.tables, async () => {
    for (const name of TABLE_NAMES) {
      const table = db.table(name);
      await table.clear();
      const rows = sealed[name];
      if (rows.length > 0) {
        await table.bulkPut(rows);
        imported += rows.length;
      }
    }
  });
  const settings = await db.settings.get('app');
  if (!settings) {
    await db.settings.put(
      (await codec.seal('settings', defaultSettings)) as unknown as typeof defaultSettings,
    );
  }
  // Una copia anterior a la v6 llega sin catálogo: se repone el de fábrica.
  if ((await db.categories.count()) === 0) {
    await db.categories.bulkPut(
      (await Promise.all(
        defaultCategories.map((category) => codec.seal('categories', category)),
      )) as unknown as typeof defaultCategories,
    );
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
