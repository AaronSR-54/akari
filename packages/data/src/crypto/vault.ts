import type { Bytes } from './encoding.js';
import {
  VAULT_AAD,
  derivePasscodeKey,
  deriveRecoveryKey,
  generateDek,
  generateDeviceKey,
  importDek,
  unwrapKey,
  wrapKey,
  type WrappedKey,
} from './keys.js';

export const VAULT_ID = 'vault';
export const VAULT_FORMAT = 'akari-vault';
export const VAULT_VERSION = 2;
export const LEGACY_VAULT_VERSION = 1;

export type KeyDerivation = {
  name: 'PBKDF2';
  hash: 'SHA-256';
  iterations: number;
  salt: string;
};

export type VaultRecovery = WrappedKey & {
  salt: string;
};

type VaultBase = {
  id: typeof VAULT_ID;
  format: typeof VAULT_FORMAT;
  createdAt: string;
  updatedAt: string;
};

export type LegacyVaultRecord = VaultBase & {
  version: typeof LEGACY_VAULT_VERSION;
  kdf: KeyDerivation;
  wrappedDek: WrappedKey;
  recovery: VaultRecovery;
  autoLockMinutes: number;
};

export type DeviceVaultRecord = VaultBase & {
  version: typeof VAULT_VERSION;
  /** Clave de datos envuelta con la clave de dispositivo. */
  device: WrappedKey;
  /** Clave AES-GCM no exportable del dispositivo, persistida con IndexedDB. */
  deviceKey: CryptoKey;
};

export type VaultRecord = DeviceVaultRecord | LegacyVaultRecord;

export type CreatedVault = {
  record: DeviceVaultRecord;
  dek: Bytes;
};

function isCryptoKey(value: unknown): value is CryptoKey {
  const candidate = value as Partial<CryptoKey> | null;
  return Boolean(
    candidate &&
      candidate.type === 'secret' &&
      candidate.algorithm?.name === 'AES-GCM' &&
      Array.isArray(candidate.usages),
  );
}

export function isVaultRecord(value: unknown): value is VaultRecord {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as {
    id?: unknown;
    format?: unknown;
    version?: unknown;
    createdAt?: unknown;
    updatedAt?: unknown;
    device?: { ciphertext?: unknown; iv?: unknown };
    deviceKey?: unknown;
    kdf?: { salt?: unknown };
    wrappedDek?: { ciphertext?: unknown };
    recovery?: { ciphertext?: unknown };
  };
  const base =
    candidate.id === VAULT_ID &&
    candidate.format === VAULT_FORMAT &&
    typeof candidate.createdAt === 'string' &&
    typeof candidate.updatedAt === 'string';
  if (!base) return false;
  if (candidate.version === VAULT_VERSION) {
    return (
      typeof candidate.device?.ciphertext === 'string' &&
      typeof candidate.device?.iv === 'string' &&
      isCryptoKey(candidate.deviceKey)
    );
  }
  if (candidate.version === LEGACY_VAULT_VERSION) {
    return (
      typeof candidate.kdf?.salt === 'string' &&
      typeof candidate.wrappedDek?.ciphertext === 'string' &&
      typeof candidate.recovery?.ciphertext === 'string'
    );
  }
  return false;
}

export function isLegacyVault(record: VaultRecord): record is LegacyVaultRecord {
  return record.version === LEGACY_VAULT_VERSION;
}

async function wrapWithDevice(dek: Bytes): Promise<{ device: WrappedKey; deviceKey: CryptoKey }> {
  const deviceKey = await generateDeviceKey();
  return {
    device: await wrapKey(dek, deviceKey, VAULT_AAD.device),
    deviceKey,
  };
}

export async function createDeviceVault(options: { now?: Date } = {}): Promise<CreatedVault> {
  const now = (options.now ?? new Date()).toISOString();
  const dek = generateDek();
  const { device, deviceKey } = await wrapWithDevice(dek);
  return {
    dek,
    record: {
      id: VAULT_ID,
      format: VAULT_FORMAT,
      version: VAULT_VERSION,
      device,
      deviceKey,
      createdAt: now,
      updatedAt: now,
    },
  };
}

export async function unwrapVaultWithDevice(record: DeviceVaultRecord): Promise<Bytes> {
  return unwrapKey(record.device, record.deviceKey, VAULT_AAD.device);
}

/** Pasa un vault antiguo al formato de clave de dispositivo conservando su DEK. */
export async function migrateVaultToDevice(
  record: LegacyVaultRecord,
  dek: Bytes,
  now = new Date(),
): Promise<DeviceVaultRecord> {
  const { device, deviceKey } = await wrapWithDevice(dek);
  return {
    id: VAULT_ID,
    format: VAULT_FORMAT,
    version: VAULT_VERSION,
    device,
    deviceKey,
    createdAt: record.createdAt,
    updatedAt: now.toISOString(),
  };
}

export async function unwrapVaultWithPasscode(
  record: LegacyVaultRecord,
  passcode: string,
): Promise<Bytes> {
  const key = await derivePasscodeKey(passcode, base64(record.kdf.salt), record.kdf.iterations);
  return unwrapKey(record.wrappedDek, key, VAULT_AAD.passcode);
}

export async function unwrapVaultWithRecovery(
  record: LegacyVaultRecord,
  recoveryKey: string,
): Promise<Bytes> {
  const key = await deriveRecoveryKey(recoveryKey, base64(record.recovery.salt));
  return unwrapKey(record.recovery, key, VAULT_AAD.recovery);
}

export async function openVaultKey(dek: Bytes): Promise<CryptoKey> {
  return importDek(dek);
}

function base64(value: string): Bytes {
  // Evita importar el decodificador en cada llamada y mantiene el error uniforme.
  try {
    const binary = atob(value);
    const bytes = new Uint8Array(binary.length);
    for (let index = 0; index < binary.length; index += 1) {
      bytes[index] = binary.charCodeAt(index);
    }
    return bytes;
  } catch {
    throw new Error('El vault no es válido');
  }
}
