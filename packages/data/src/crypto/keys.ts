import {
  base32ToBytes,
  base64ToBytes,
  bytesToBase32,
  bytesToBase64,
  randomBytes,
  utf8,
  type Bytes,
} from './encoding.js';
import { invalidKeyError, VaultError } from './errors.js';

export const KEY_BYTES = 32;
export const SALT_BYTES = 16;
export const IV_BYTES = 12;
export const RECOVERY_KEY_BYTES = 20;
export const PBKDF2_ITERATIONS = 600_000;
export const PASSCODE_MIN_LENGTH = 8;

export const VAULT_AAD = {
  passcode: 'akari:vault:passcode:v1',
  recovery: 'akari:vault:recovery:v1',
  device: 'akari:vault:device:v1',
} as const;
export const RECOVERY_INFO = 'akari:vault:recovery:v1';

export type WrappedKey = {
  iv: string;
  ciphertext: string;
};

function subtle(): SubtleCrypto {
  const crypto = globalThis.crypto;
  if (!crypto?.subtle) {
    throw new VaultError('locked', 'Este navegador no permite cifrar los datos locales');
  }
  return crypto.subtle;
}

export function normalizePasscode(passcode: string): string {
  return passcode.normalize('NFC');
}

export function assertPasscode(passcode: string): void {
  if (normalizePasscode(passcode).length < PASSCODE_MIN_LENGTH) {
    throw new VaultError(
      'weak-passcode',
      `La contraseña debe tener al menos ${PASSCODE_MIN_LENGTH} caracteres`,
    );
  }
}

export async function derivePasscodeKey(
  passcode: string,
  salt: Bytes,
  iterations = PBKDF2_ITERATIONS,
): Promise<CryptoKey> {
  const material = await subtle().importKey('raw', utf8(normalizePasscode(passcode)), 'PBKDF2', false, [
    'deriveKey',
  ]);
  return subtle().deriveKey(
    { name: 'PBKDF2', salt, iterations, hash: 'SHA-256' },
    material,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
}

export async function deriveRecoveryKey(recoveryKey: string, salt: Bytes): Promise<CryptoKey> {
  const raw = base32ToBytes(recoveryKey);
  if (raw.length < RECOVERY_KEY_BYTES) throw invalidKeyError();
  const material = await subtle().importKey('raw', raw, 'HKDF', false, ['deriveKey']);
  return subtle().deriveKey(
    { name: 'HKDF', hash: 'SHA-256', salt, info: utf8(RECOVERY_INFO) },
    material,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
}

export async function wrapKey(
  rawKey: Bytes,
  wrappingKey: CryptoKey,
  additionalData: string,
): Promise<WrappedKey> {
  const iv = randomBytes(IV_BYTES);
  const ciphertext = await subtle().encrypt(
    { name: 'AES-GCM', iv, additionalData: utf8(additionalData) },
    wrappingKey,
    rawKey,
  );
  return { iv: bytesToBase64(iv), ciphertext: bytesToBase64(new Uint8Array(ciphertext)) };
}

export async function unwrapKey(
  wrapped: WrappedKey,
  wrappingKey: CryptoKey,
  additionalData: string,
): Promise<Bytes> {
  try {
    const plaintext = await subtle().decrypt(
      {
        name: 'AES-GCM',
        iv: base64ToBytes(wrapped.iv),
        additionalData: utf8(additionalData),
      },
      wrappingKey,
      base64ToBytes(wrapped.ciphertext),
    );
    return new Uint8Array(plaintext);
  } catch {
    throw invalidKeyError();
  }
}

export function generateDek(): Bytes {
  return randomBytes(KEY_BYTES);
}

/** Clave de dispositivo no exportable; se guarda en IndexedDB y nunca sale del perfil. */
export async function generateDeviceKey(): Promise<CryptoKey> {
  return subtle().generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}

export function generateRecoveryKey(): string {
  return bytesToBase32(randomBytes(RECOVERY_KEY_BYTES));
}

export async function importDek(raw: Bytes): Promise<CryptoKey> {
  return subtle().importKey('raw', raw, { name: 'AES-GCM' }, false, ['encrypt', 'decrypt']);
}
