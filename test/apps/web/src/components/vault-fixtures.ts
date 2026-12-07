import { bytesToBase64, randomBytes } from '@data/crypto/encoding.js';
import {
  VAULT_AAD,
  derivePasscodeKey,
  deriveRecoveryKey,
  generateRecoveryKey,
  wrapKey,
} from '@data/crypto/keys.js';
import type { LegacyVaultRecord } from '@data/crypto/vault.js';

const ITERATIONS = 10;

/** Construye un vault v1 como los que existían antes del desbloqueo automático. */
export async function legacyVaultRecord(passcode: string): Promise<LegacyVaultRecord> {
  const dek = randomBytes(32);
  const salt = randomBytes(16);
  const passcodeKey = await derivePasscodeKey(passcode, salt, ITERATIONS);
  const recoveryKey = generateRecoveryKey();
  const recoverySalt = randomBytes(16);
  const recoveryWrappingKey = await deriveRecoveryKey(recoveryKey, recoverySalt);
  const now = new Date().toISOString();
  return {
    id: 'vault',
    format: 'akari-vault',
    version: 1,
    kdf: { name: 'PBKDF2', hash: 'SHA-256', iterations: ITERATIONS, salt: bytesToBase64(salt) },
    wrappedDek: await wrapKey(dek, passcodeKey, VAULT_AAD.passcode),
    recovery: {
      ...(await wrapKey(dek, recoveryWrappingKey, VAULT_AAD.recovery)),
      salt: bytesToBase64(recoverySalt),
    },
    autoLockMinutes: 15,
    createdAt: now,
    updatedAt: now,
  };
}
