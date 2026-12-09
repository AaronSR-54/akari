import { afterEach, describe, expect, it } from 'vitest';
import { AkariDB } from '@data/db.js';
import {
  base32ToBytes,
  base64ToBytes,
  bytesToBase32,
  bytesToBase64,
  formatRecoveryKey,
  normalizeBase32,
  randomBytes,
} from '@data/crypto/encoding.js';
import { VaultError } from '@data/crypto/errors.js';
import {
  derivePasscodeKey,
  deriveRecoveryKey,
  generateRecoveryKey,
  importDek,
  unwrapKey,
  VAULT_AAD,
  wrapKey,
} from '@data/crypto/keys.js';
import { createCodec } from '@data/crypto/codec.js';
import { isSealedRow, openEntity, sealEntity } from '@data/crypto/sealed.js';
import { countPlaintextRows, sealDatabase } from '@data/crypto/seal-database.js';
import {
  createDeviceVault,
  isLegacyVault,
  isVaultRecord,
  migrateVaultToDevice,
  unwrapVaultWithDevice,
  unwrapVaultWithPasscode,
  unwrapVaultWithRecovery,
  type LegacyVaultRecord,
} from '@data/crypto/vault.js';
import { createRepositories } from '@data/repositories.js';
import { registerDuePayments } from '@akari/domain';

const PASSCODE = 'contraseña-larga';
const ITERATIONS = 10;

let db: AkariDB | null = null;

afterEach(async () => {
  if (db) {
    await db.delete();
    db = null;
  }
});

describe('codificación', () => {
  it('convierte bytes a base64 y vuelve sin perder información', () => {
    const bytes = randomBytes(64);
    expect(base64ToBytes(bytesToBase64(bytes))).toEqual(bytes);
  });

  it('convierte bytes a base32 y vuelve sin perder información', () => {
    const bytes = randomBytes(20);
    expect(base32ToBytes(bytesToBase32(bytes))).toEqual(bytes);
  });

  it('normaliza los caracteres ambiguos de la clave de recuperación', () => {
    expect(normalizeBase32('oi-l u')).toBe('011V');
    expect(formatRecoveryKey('abcd efgh')).toBe('ABCD-EFGH');
  });
});

describe('derivación y envoltura de claves', () => {
  it('envuelve y desenvuelve la clave de datos con la contraseña', async () => {
    const dek = randomBytes(32);
    const salt = randomBytes(16);
    const key = await derivePasscodeKey(PASSCODE, salt, ITERATIONS);
    const wrapped = await wrapKey(dek, key, VAULT_AAD.passcode);
    const sameKey = await derivePasscodeKey(PASSCODE, salt, ITERATIONS);
    expect(await unwrapKey(wrapped, sameKey, VAULT_AAD.passcode)).toEqual(dek);
  });

  it('rechaza una contraseña distinta', async () => {
    const dek = randomBytes(32);
    const salt = randomBytes(16);
    const wrapped = await wrapKey(dek, await derivePasscodeKey(PASSCODE, salt, ITERATIONS), VAULT_AAD.passcode);
    const other = await derivePasscodeKey('otra-contraseña', salt, ITERATIONS);
    await expect(unwrapKey(wrapped, other, VAULT_AAD.passcode)).rejects.toBeInstanceOf(VaultError);
  });

  it('deriva la clave de recuperación con HKDF', async () => {
    const salt = randomBytes(16);
    const dek = randomBytes(32);
    const recoveryKey = generateRecoveryKey();
    const wrapped = await wrapKey(dek, await deriveRecoveryKey(recoveryKey, salt), VAULT_AAD.recovery);
    expect(
      await unwrapKey(
        wrapped,
        await deriveRecoveryKey(formatRecoveryKey(recoveryKey).toLowerCase(), salt),
        VAULT_AAD.recovery,
      ),
    ).toEqual(dek);
  });
});

describe('vault', () => {
  it('crea y abre un vault con la clave de dispositivo, sin contraseña', async () => {
    const created = await createDeviceVault();
    expect(created.record.version).toBe(2);
    expect(isVaultRecord(created.record)).toBe(true);
    expect(isLegacyVault(created.record)).toBe(false);
    expect(created.record.deviceKey.extractable).toBe(false);
    expect(await unwrapVaultWithDevice(created.record)).toEqual(created.dek);
  });

  it('detecta un vault de dispositivo manipulado', async () => {
    const created = await createDeviceVault();
    const tampered = {
      ...created.record,
      device: {
        ...created.record.device,
        ciphertext: `${created.record.device.ciphertext.slice(0, -4)}AAAA`,
      },
    };
    await expect(unwrapVaultWithDevice(tampered)).rejects.toMatchObject({
      code: 'invalid-key',
    });
  });

  it('migra un vault antiguo con contraseña y conserva la clave de datos', async () => {
    const legacy = await legacyVault();
    expect(isLegacyVault(legacy.record)).toBe(true);
    const dek = await unwrapVaultWithPasscode(legacy.record, PASSCODE);
    const migrated = await migrateVaultToDevice(legacy.record, dek);

    expect(migrated.version).toBe(2);
    expect('kdf' in migrated).toBe(false);
    expect('recovery' in migrated).toBe(false);
    expect(await unwrapVaultWithDevice(migrated)).toEqual(dek);
    expect(await unwrapVaultWithPasscode(legacy.record, PASSCODE)).toEqual(legacy.dek);
  });

  it('migra desde la clave de recuperación del vault antiguo', async () => {
    const legacy = await legacyVault();
    const dek = await unwrapVaultWithRecovery(legacy.record, legacy.recoveryKey);
    const migrated = await migrateVaultToDevice(legacy.record, dek);
    expect(await unwrapVaultWithDevice(migrated)).toEqual(legacy.dek);
  });

  it('rechaza contraseñas y claves incorrectas con el mismo error', async () => {
    const legacy = await legacyVault();
    await expect(unwrapVaultWithPasscode(legacy.record, 'incorrecta')).rejects.toMatchObject({
      code: 'invalid-key',
    });
    await expect(unwrapVaultWithRecovery(legacy.record, 'ZZZZ-ZZZZ')).rejects.toMatchObject({
      code: 'invalid-key',
    });
  });
});

async function legacyVault(): Promise<{ record: LegacyVaultRecord; dek: Uint8Array<ArrayBuffer>; recoveryKey: string }> {
  const dek = randomBytes(32);
  const salt = randomBytes(16);
  const passcodeKey = await derivePasscodeKey(PASSCODE, salt, ITERATIONS);
  const recoveryKey = generateRecoveryKey();
  const recoverySalt = randomBytes(16);
  const recoveryWrappingKey = await deriveRecoveryKey(recoveryKey, recoverySalt);
  const now = new Date().toISOString();
  return {
    dek,
    recoveryKey,
    record: {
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
    },
  };
}

describe('filas selladas', () => {
  async function key() {
    return importDek(randomBytes(32));
  }

  it('cifra la entidad y conserva los campos índice', async () => {
    const dek = await key();
    const movement = {
      id: 'mov-1',
      accountId: 'acc-1',
      date: '2026-01-02',
      concept: 'Cena secreta',
      amountMinor: 4200,
      currency: 'EUR',
    };
    const row = await sealEntity('movements', movement, dek);
    expect(isSealedRow(row)).toBe(true);
    expect(row.accountId).toBe('acc-1');
    expect(row.date).toBe('2026-01-02');
    expect(JSON.stringify(row)).not.toContain('Cena secreta');
    expect(await openEntity('movements', row, dek)).toEqual(movement);
  });

  it('rechaza un sobre abierto desde otra tabla', async () => {
    const dek = await key();
    const row = await sealEntity('accounts', { id: 'acc-1', name: 'Cuenta' }, dek);
    await expect(openEntity('groups', row, dek)).rejects.toBeInstanceOf(VaultError);
  });

  it('rechaza un campo índice manipulado', async () => {
    const dek = await key();
    const row = await sealEntity(
      'movements',
      { id: 'mov-1', accountId: 'acc-1', date: '2026-01-02', concept: 'Cena' },
      dek,
    );
    await expect(openEntity('movements', { ...row, date: '2026-02-02' }, dek)).rejects.toBeInstanceOf(VaultError);
  });

  it('deja pasar las filas sin cifrar para la migración', async () => {
    const dek = await key();
    const plain = { id: 'acc-1', name: 'Cuenta' };
    expect(await openEntity('accounts', plain, dek)).toEqual(plain);
  });
});

describe('códec', () => {
  it('falla al leer y escribir cuando está bloqueado', async () => {
    const codec = createCodec();
    codec.lock();
    await expect(codec.open('accounts', { id: 'a' })).rejects.toMatchObject({ code: 'locked' });
    await expect(codec.seal('accounts', { id: 'a' })).rejects.toMatchObject({ code: 'locked' });
  });

  it('en modo plano no transforma las filas', async () => {
    const codec = createCodec();
    const entity = { id: 'a', name: 'Cuenta' };
    expect(await codec.seal('accounts', entity)).toEqual(entity);
    expect(await codec.open('accounts', entity)).toEqual(entity);
  });
});

describe('migración de cifrado', () => {
  it('sella las filas existentes, es idempotente y conserva los datos', async () => {
    db = new AkariDB(`crypto-seal-${Math.random().toString(36).slice(2)}`);
    const plainRepositories = createRepositories(db);
    const now = '2026-11-01T00:00:00.000Z';
    await plainRepositories.accounts.put({
      id: 'acc-1',
      name: 'Cuenta privada',
      type: 'personal',
      currency: 'EUR',
      initialBalanceMinor: 120000,
      includeInTotal: true,
      createdAt: now,
      updatedAt: now,
    });
    await plainRepositories.movements.put({
      id: 'mov-1',
      accountId: 'acc-1',
      type: 'expense',
      amountMinor: 2050,
      currency: 'EUR',
      date: '2026-11-02',
      concept: 'Compra privada',
      category: 'Ocio',
      createdAt: now,
    });
    await plainRepositories.settings.update({ displayName: 'Ana', onboardingCompleted: true });

    const created = await createDeviceVault();
    const dek = await importDek(created.dek);
    expect(await countPlaintextRows(db)).toBeGreaterThan(0);
    const result = await sealDatabase(db, dek);
    expect(result.sealed).toBe(result.total);
    expect(await countPlaintextRows(db)).toBe(0);

    const raw = await db.movements.get('mov-1');
    expect(JSON.stringify(raw)).not.toContain('Compra privada');
    expect(JSON.stringify(raw)).not.toContain('2050');

    const sealedRepositories = createRepositories(db, codecWith(dek));
    const movement = await sealedRepositories.movements.get('mov-1');
    expect(movement?.concept).toBe('Compra privada');
    expect(movement?.amountMinor).toBe(2050);
    expect((await sealedRepositories.settings.get()).displayName).toBe('Ana');

    const again = await sealDatabase(db, dek);
    expect(again.sealed).toBe(0);
    expect(await sealedRepositories.accounts.list()).toHaveLength(1);
  });
});

function codecWith(dek: CryptoKey) {
  const codec = createCodec();
  codec.unlock(dek);
  return codec;
}

describe('servicios de dominio con espacio cifrado', () => {
  it('registra pagos vencidos dentro de la transacción de los repositorios', async () => {
    db = new AkariDB(`crypto-service-${Math.random().toString(36).slice(2)}`);
    const created = await createDeviceVault();
    const codec = createCodec();
    codec.unlock(await importDek(created.dek));
    const repositories = createRepositories(db, codec);
    const now = '2026-11-01T00:00:00.000Z';
    await repositories.accounts.put({
      id: 'acc-1',
      name: 'Cuenta',
      type: 'personal',
      currency: 'EUR',
      initialBalanceMinor: 100000,
      includeInTotal: true,
      createdAt: now,
      updatedAt: now,
    });
    await repositories.recurrences.put({
      id: 'rec-1',
      accountId: 'acc-1',
      type: 'expense',
      amountMinor: 750,
      currency: 'EUR',
      concept: 'Cuota automática',
      category: 'Ocio',
      frequency: 'monthly',
      nextDate: '2026-11-15',
      createdAt: now,
    });

    const movements = await registerDuePayments(repositories, {
      today: new Date('2026-11-29T12:00:00.000Z'),
    });

    expect(movements).toHaveLength(1);
    expect((await repositories.movements.list())[0]?.concept).toBe('Cuota automática');
  });
});
