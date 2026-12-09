import type { AkariDB } from '../db.js';
import { DATA_TABLES } from '../tables.js';
import { isSealedRow, sealEntity } from './sealed.js';

export type SealResult = {
  sealed: number;
  total: number;
};

/**
 * Cifra las filas que aún están en claro. Calcula todos los sobres antes de
 * abrir la transacción para no dejar una transacción de IndexedDB inactiva
 * mientras WebCrypto trabaja. Es idempotente: las filas ya selladas se saltan.
 */
export async function sealDatabase(db: AkariDB, dek: CryptoKey): Promise<SealResult> {
  const pending: Array<{ table: (typeof DATA_TABLES)[number]; row: unknown }> = [];
  let total = 0;

  for (const table of DATA_TABLES) {
    const rows = (await db.table(table).toArray()) as Array<Record<string, unknown>>;
    total += rows.length;
    for (const row of rows) {
      if (isSealedRow(row)) continue;
      if (typeof row.id !== 'string') continue;
      pending.push({ table, row: await sealEntity(table, row as { id: string }, dek) });
    }
  }

  if (pending.length > 0) {
    await db.transaction(
      'rw',
      DATA_TABLES.map((table) => db.table(table)),
      async () => {
        for (const item of pending) {
          await db.table(item.table).put(item.row);
        }
      },
    );
  }

  return { sealed: pending.length, total };
}

/** Filas que todavía no tienen sobre cifrado; sirve para decidir la migración. */
export async function countPlaintextRows(db: AkariDB): Promise<number> {
  let pending = 0;
  for (const table of DATA_TABLES) {
    const rows = (await db.table(table).toArray()) as unknown[];
    pending += rows.filter((row) => !isSealedRow(row)).length;
  }
  return pending;
}
