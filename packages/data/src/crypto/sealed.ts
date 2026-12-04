import {
  base64ToBytes,
  bytesToBase64,
  fromUtf8,
  randomBytes,
  utf8,
  type Bytes,
} from './encoding.js';
import { IV_BYTES } from './keys.js';
import { VaultError } from './errors.js';
import { INDEXED_FIELDS, type DataTable } from '../tables.js';

export const SEALED_VERSION = 1;
const SEALED_PREFIX = 'v1';

export type SealedRow = {
  id: string;
  __v: typeof SEALED_VERSION;
  __enc: string;
} & Record<string, unknown>;

export type SealedEntity = { id: string } & Record<string, unknown>;

function subtle(): SubtleCrypto {
  if (!globalThis.crypto?.subtle) {
    throw new VaultError('locked', 'Este navegador no permite cifrar los datos locales');
  }
  return globalThis.crypto.subtle;
}

export function isSealedRow(value: unknown): value is SealedRow {
  return (
    Boolean(value) &&
    typeof value === 'object' &&
    typeof (value as SealedRow).id === 'string' &&
    (value as SealedRow).__v === SEALED_VERSION &&
    typeof (value as SealedRow).__enc === 'string'
  );
}

function rowAad(table: DataTable, id: string): Bytes {
  return utf8(`akari:row:v1:${table}:${id}`);
}

export async function sealEntity(
  table: DataTable,
  entity: SealedEntity,
  dek: CryptoKey,
): Promise<SealedRow> {
  const id = String(entity.id);
  const iv = randomBytes(IV_BYTES);
  const ciphertext = await subtle().encrypt(
    { name: 'AES-GCM', iv, additionalData: rowAad(table, id) },
    dek,
    utf8(JSON.stringify(entity)),
  );
  const row: SealedRow = {
    id,
    __v: SEALED_VERSION,
    __enc: `${SEALED_PREFIX}.${bytesToBase64(iv)}.${bytesToBase64(new Uint8Array(ciphertext))}`,
  };
  for (const field of INDEXED_FIELDS[table]) {
    const value = entity[field];
    if (value !== undefined && value !== null) row[field] = value;
  }
  return row;
}

export async function openEntity<T extends { id: string }>(
  table: DataTable,
  row: SealedRow | T,
  dek: CryptoKey,
): Promise<T> {
  if (!isSealedRow(row)) return row as T;

  const parts = row.__enc.split('.');
  if (parts.length !== 3 || parts[0] !== SEALED_PREFIX) {
    throw new VaultError('tampered', 'Los datos locales no se pueden leer');
  }

  let entity: T;
  try {
    const plaintext = await subtle().decrypt(
      {
        name: 'AES-GCM',
        iv: base64ToBytes(parts[1]!),
        additionalData: rowAad(table, row.id),
      },
      dek,
      base64ToBytes(parts[2]!),
    );
    const parsed = JSON.parse(fromUtf8(new Uint8Array(plaintext))) as unknown;
    if (!parsed || typeof parsed !== 'object') throw new Error('fila vacía');
    entity = parsed as T;
  } catch (error) {
    if (error instanceof VaultError) throw error;
    throw new VaultError('tampered', 'Los datos locales no se pueden leer');
  }

  if (entity.id !== row.id) {
    throw new VaultError('tampered', 'Los datos locales no se pueden leer');
  }
  for (const field of INDEXED_FIELDS[table]) {
    const plain = (row as Record<string, unknown>)[field];
    if (plain !== undefined && plain !== (entity as Record<string, unknown>)[field]) {
      throw new VaultError('tampered', 'Los datos locales no se pueden leer');
    }
  }
  return entity;
}
