import { VaultError } from './errors.js';
import { openEntity, sealEntity, type SealedEntity, type SealedRow } from './sealed.js';
import type { DataTable } from '../tables.js';

export type CodecMode = 'plain' | 'locked' | 'unlocked';

/**
 * Puente entre entidades y filas almacenadas. En modo `plain` (instalación sin
 * contraseña o demo) no transforma nada; en `unlocked` cifra y descifra; en
 * `locked` falla para que ninguna vista lea sobres sin descifrar.
 */
export type DataCodec = {
  readonly mode: CodecMode;
  readonly dek: CryptoKey | null;
  unlock(dek: CryptoKey): void;
  lock(): void;
  markPlain(): void;
  seal<T extends SealedEntity>(table: DataTable, entity: T): Promise<SealedRow | T>;
  open<T extends { id: string }>(table: DataTable, row: SealedRow | T): Promise<T>;
};

export function createCodec(): DataCodec {
  let mode: CodecMode = 'plain';
  let dek: CryptoKey | null = null;

  const assertReadable = () => {
    if (mode === 'locked') {
      throw new VaultError('locked', 'El espacio local está bloqueado');
    }
  };

  return {
    get mode() {
      return mode;
    },
    get dek() {
      return dek;
    },
    unlock(key) {
      dek = key;
      mode = 'unlocked';
    },
    lock() {
      dek = null;
      mode = 'locked';
    },
    markPlain() {
      dek = null;
      mode = 'plain';
    },
    async seal(table, entity) {
      assertReadable();
      if (mode === 'plain') return entity;
      return sealEntity(table, entity, dek!);
    },
    async open(table, row) {
      assertReadable();
      if (mode === 'plain') return row as never;
      return openEntity(table, row, dek!);
    },
  };
}
