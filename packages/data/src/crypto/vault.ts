import { bytesToBase64, randomBytes, type Bytes } from './encoding.js';
import {
  assertPasscode,
  derivePasscodeKey,
  deriveRecoveryKey,
  generateDek,
  generateRecoveryKey,
  importDek,
  VAULT_AAD,
  PBKDF2_ITERATIONS,
  SALT_BYTES,
  unwrapKey,
  wrapKey,
  type WrappedKey,
} from './keys.js';

export const VAULT_ID = 'vault';
export const VAULT_FORMAT = 'akari-vault';
export const VAULT_VERSION = 1;
export const DEFAULT_AUTO_LOCK_MINUTES = 15;

export type KeyDerivation = {
  name: 'PBKDF2';
  hash: 'SHA-256';
  iterations: number;
  salt: string;
};

export type VaultRecovery = WrappedKey & {
  salt: string;
};

export type VaultRecord = {
  id: typeof VAULT_ID;
  format: typeof VAULT_FORMAT;
  version: typeof VAULT_VERSION;
  kdf: KeyDerivation;
  wrappedDek: WrappedKey;
  recovery: VaultRecovery;
  autoLockMinutes: number;
  createdAt: string;
  updatedAt: string;
};

export type CreatedVault = {
  record: VaultRecord;
  dek: Bytes;
  recoveryKey: string;
};

export function isVaultRecord(value: unknown): value is VaultRecord {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Partial<VaultRecord>;
  return (
    candidate.id === VAULT_ID &&
    candidate.format === VAULT_FORMAT &&
    candidate.version === VAULT_VERSION &&
    typeof candidate.kdf?.salt === 'string' &&
    typeof candidate.wrappedDek?.ciphertext === 'string' &&
    typeof candidate.recovery?.ciphertext === 'string'
  );
}

export async function createVault(
  passcode: string,
  options: { autoLockMinutes?: number; now?: Date; iterations?: number } = {},
): Promise<CreatedVault> {
  assertPasscode(passcode);
  const now = (options.now ?? new Date()).toISOString();
  const iterations = options.iterations ?? PBKDF2_ITERATIONS;
  const dek = generateDek();
  const salt = randomBytes(SALT_BYTES);
  const passcodeKey = await derivePasscodeKey(passcode, salt, iterations);
  const wrappedDek = await wrapKey(dek, passcodeKey, VAULT_AAD.passcode);

  const recoveryKey = generateRecoveryKey();
  const recoverySalt = randomBytes(SALT_BYTES);
  const recoveryWrappingKey = await deriveRecoveryKey(recoveryKey, recoverySalt);
  const recovery = {
    ...(await wrapKey(dek, recoveryWrappingKey, VAULT_AAD.recovery)),
    salt: bytesToBase64(recoverySalt),
  };

  return {
    dek,
    recoveryKey,
    record: {
      id: VAULT_ID,
      format: VAULT_FORMAT,
      version: VAULT_VERSION,
      kdf: {
        name: 'PBKDF2',
        hash: 'SHA-256',
        iterations,
        salt: bytesToBase64(salt),
      },
      wrappedDek,
      recovery,
      autoLockMinutes: options.autoLockMinutes ?? DEFAULT_AUTO_LOCK_MINUTES,
      createdAt: now,
      updatedAt: now,
    },
  };
}

export async function unwrapVaultWithPasscode(
  record: VaultRecord,
  passcode: string,
): Promise<Bytes> {
  const key = await derivePasscodeKey(passcode, base64(record.kdf.salt), record.kdf.iterations);
  return unwrapKey(record.wrappedDek, key, VAULT_AAD.passcode);
}

export async function unwrapVaultWithRecovery(
  record: VaultRecord,
  recoveryKey: string,
): Promise<Bytes> {
  const key = await deriveRecoveryKey(recoveryKey, base64(record.recovery.salt));
  return unwrapKey(record.recovery, key, VAULT_AAD.recovery);
}

export async function rewrapPasscode(
  record: VaultRecord,
  dek: Bytes,
  newPasscode: string,
  now = new Date(),
): Promise<VaultRecord> {
  assertPasscode(newPasscode);
  const salt = randomBytes(SALT_BYTES);
  const passcodeKey = await derivePasscodeKey(newPasscode, salt, record.kdf.iterations);
  return {
    ...record,
    kdf: {
      name: 'PBKDF2',
      hash: 'SHA-256',
      iterations: record.kdf.iterations,
      salt: bytesToBase64(salt),
    },
    wrappedDek: await wrapKey(dek, passcodeKey, VAULT_AAD.passcode),
    updatedAt: now.toISOString(),
  };
}

export async function updateAutoLock(
  record: VaultRecord,
  autoLockMinutes: number,
  now = new Date(),
): Promise<VaultRecord> {
  return {
    ...record,
    autoLockMinutes: Math.max(1, Math.round(autoLockMinutes)),
    updatedAt: now.toISOString(),
  };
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
