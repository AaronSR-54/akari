export { AkariDB, openDatabase, SCHEMA_VERSION } from './db.js';
export { DEMO_ID_PREFIX, isDemoEntityId } from './demo.js';
export {
  createRepositories,
  runStorage,
  wrapRepository,
  type AkariRepositories,
} from './repositories.js';
export {
  backupToJson,
  backupTables,
  clearDatabase,
  decryptBackup,
  ENCRYPTED_BACKUP_FORMAT,
  encryptBackup,
  exportBackup,
  importBackup,
  isEncryptedBackup,
  validateBackup,
  type AkariBackup,
  type BackupWarning,
  type EncryptedBackup,
} from './backup.js';
export {
  DEMO_SEED_VERSION,
  demoAccounts,
  demoGroupExpenses,
  demoGroups,
  demoInstallments,
  demoMovements,
  demoPlannedMovements,
  demoRecurrences,
  demoTransfers,
  seedDemoData,
} from './seed.js';
export {
  discardDemoData,
  getStorageStatus,
  loadDemoDatabase,
  resetDatabase,
  storageErrorMessage,
  type StorageStatus,
} from './lifecycle.js';
export { createSyncEngine, type SyncEngine, type SyncEngineOptions } from './sync/engine.js';
export { createSupabaseGateway } from './sync/supabase-gateway.js';
export { fromRemoteRow, toRemoteRow, type SyncEntity } from './sync/mapping.js';
export {
  bootstrapLocalState,
  clearSyncedData,
  clearSyncState,
  countPendingChanges,
  getLastSyncedAt,
  getSyncOwner,
  hasLocalData,
  setLastSyncedAt,
  setSyncOwner,
  syncKey,
} from './sync/state.js';
export { createTrackedRepositories, type LocalChangeListener } from './sync/tracked.js';
export {
  REMOTE_TABLE,
  SYNC_TABLES,
  type CloudGateway,
  type CloudRow,
  type SyncMetaRow,
  type SyncResult,
  type SyncStateRow,
  type SyncTable,
} from './sync/types.js';
export {
  DATA_TABLES,
  INDEXED_FIELDS,
  isDataTable,
  type DataTable,
} from './tables.js';
export {
  base32ToBytes,
  base64ToBytes,
  bytesToBase32,
  bytesToBase64,
  formatRecoveryKey,
  fromUtf8,
  normalizeBase32,
  randomBytes,
  utf8,
} from './crypto/encoding.js';
export {
  VAULT_FORMAT,
  VAULT_ID,
  VAULT_VERSION,
  createDeviceVault,
  isLegacyVault,
  isVaultRecord,
  migrateVaultToDevice,
  openVaultKey,
  unwrapVaultWithDevice,
  unwrapVaultWithPasscode,
  unwrapVaultWithRecovery,
  type CreatedVault,
  type DeviceVaultRecord,
  type KeyDerivation,
  type LegacyVaultRecord,
  type VaultRecord,
  type VaultRecovery,
} from './crypto/vault.js';
export {
  PASSCODE_MIN_LENGTH,
  PBKDF2_ITERATIONS,
  derivePasscodeKey,
  deriveRecoveryKey,
  generateDeviceKey,
  generateRecoveryKey,
  importDek,
  type WrappedKey,
} from './crypto/keys.js';
export { VaultError, type VaultErrorCode } from './crypto/errors.js';
export { createCodec, type CodecMode, type DataCodec } from './crypto/codec.js';
export {
  isSealedRow,
  openEntity,
  sealEntity,
  type SealedEntity,
  type SealedRow,
} from './crypto/sealed.js';
export { countPlaintextRows, sealDatabase, type SealResult } from './crypto/seal-database.js';
export { deleteVault, readVault, writeVault } from './vault-store.js';
