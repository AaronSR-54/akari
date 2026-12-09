import type { AkariDB } from './db.js';
import { isVaultRecord, VAULT_ID, type VaultRecord } from './crypto/vault.js';

export async function readVault(db: AkariDB): Promise<VaultRecord | null> {
  const row = await db.vault.get(VAULT_ID);
  return isVaultRecord(row) ? row : null;
}

export async function writeVault(db: AkariDB, record: VaultRecord): Promise<void> {
  await db.vault.put(record);
}

export async function deleteVault(db: AkariDB): Promise<void> {
  await db.vault.delete(VAULT_ID);
}
