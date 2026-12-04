import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { StorageError, aggregateBalances, getGroupSummary } from '@akari/domain';
import { AkariDB } from '@data/db.js';
import { createRepositories as buildRepositories } from '@data/repositories.js';
import {
  discardDemoData,
  getStorageStatus,
  loadDemoDatabase,
  resetDatabase,
  storageErrorMessage,
} from '@data/lifecycle.js';
import { wrapRepository } from '@data/repositories.js';
import { DEMO_SEED_VERSION } from '@data/seed.js';
import { createVault } from '@data/crypto/vault.js';
import { readVault, writeVault } from '@data/vault-store.js';

let db: AkariDB;

beforeEach(() => {
  db = new AkariDB(`lifecycle-${Math.random().toString(36).slice(2)}`);
});

afterEach(async () => {
  await db.delete();
});

describe('lifecycle', () => {
  it('carga datos de ejemplo coherentes y permite reiniciar', async () => {
    await loadDemoDatabase(db, new Date('2026-11-15T12:00:00.000Z'));
    const repositories = buildRepositories(db);
    expect(await repositories.accounts.list()).toHaveLength(3);
    const settings = await repositories.settings.get();
    expect(settings.onboardingCompleted).toBe(true);
    expect(settings.demoSeedVersion).toBe(DEMO_SEED_VERSION);
    const accounts = await repositories.accounts.list();
    const movements = await repositories.movements.list();
    const totals = aggregateBalances(accounts, movements);
    expect(accounts.map((account) => account.bankId).sort()).toEqual([
      'bbva',
      'caixabank',
      'santander',
    ]);
    expect(totals.find((entry) => entry.currency === 'EUR')?.minor).toBe(1587801);
    expect(movements.every((movement) => /^\d{4}-\d{2}-\d{2}$/.test(movement.date))).toBe(true);
    const demoWeek = new Set(
      movements
        .filter((movement) => movement.date >= '2026-11-09' && movement.date <= '2026-11-15')
        .map((movement) => movement.date),
    );
    expect(demoWeek.size).toBe(7);
    const summary = await getGroupSummary(repositories, 'demo-grp-flat');
    expect(summary?.pendingTotalMinor).toBeGreaterThan(0);

    await resetDatabase(db);
    expect(await repositories.accounts.list()).toHaveLength(0);
    expect((await repositories.settings.get()).onboardingCompleted).toBe(false);
    expect(await db.movements.count()).toBe(0);
    expect(await db.groupExpenses.count()).toBe(0);
  });

  it('descarta la demo y conserva los datos propios', async () => {
    await loadDemoDatabase(db, new Date('2026-11-15T12:00:00.000Z'));
    const repositories = buildRepositories(db);
    const now = '2026-11-29T10:00:00.000Z';
    await repositories.accounts.put({
      id: 'acc_mine',
      name: 'Cuenta propia',
      type: 'personal',
      currency: 'EUR',
      initialBalanceMinor: 5000,
      includeInTotal: true,
      createdAt: now,
      updatedAt: now,
    });
    await db.syncState.put({
      key: 'accounts:demo-acc-day',
      table: 'accounts',
      entityId: 'demo-acc-day',
      updatedAt: now,
      deletedAt: null,
      dirty: 1,
    });
    await db.syncState.put({
      key: 'accounts:acc_mine',
      table: 'accounts',
      entityId: 'acc_mine',
      updatedAt: now,
      deletedAt: null,
      dirty: 1,
    });

    await discardDemoData(db);

    expect(await db.accounts.get('demo-acc-day')).toBeUndefined();
    expect(await db.accounts.get('acc_mine')).toBeTruthy();
    expect(await db.movements.count()).toBe(0);
    expect(await db.recurrences.count()).toBe(0);
    expect(await db.installments.count()).toBe(0);
    expect(await db.groups.count()).toBe(0);
    expect(await db.groupExpenses.count()).toBe(0);
    expect(await db.transfers.count()).toBe(0);
    expect(await db.syncState.get('accounts:demo-acc-day')).toBeUndefined();
    expect(await db.syncState.get('accounts:acc_mine')).toBeTruthy();
    const settings = await repositories.settings.get();
    expect(settings.demoLoaded).toBe(false);
    expect(settings.demoSeedVersion).toBeUndefined();
  });

  it('el reinicio elimina la contraseña y la clave de recuperación', async () => {
    const created = await createVault('contraseña-larga', { iterations: 10 });
    await writeVault(db, created.record);
    expect(await readVault(db)).not.toBeNull();

    await resetDatabase(db);

    expect(await readVault(db)).toBeNull();
    expect(await db.vault.count()).toBe(0);
  });

  it('cargar la demo conserva el vault del dispositivo', async () => {
    const created = await createVault('contraseña-larga', { iterations: 10 });
    await writeVault(db, created.record);

    await loadDemoDatabase(db, new Date('2026-11-15T12:00:00.000Z'));

    expect(await readVault(db)).not.toBeNull();
    expect(await db.accounts.count()).toBeGreaterThan(0);
  });

  it('informa del estado del almacenamiento', async () => {
    const status = await getStorageStatus();
    expect(typeof status.available).toBe('boolean');
    expect(status.message.length).toBeGreaterThan(10);
  });

  it('convierte errores de cuota en StorageError accionable', async () => {
    const wrapped = wrapRepository({
      save: async () => {
        throw new DOMException('The quota has been exceeded.', 'QuotaExceededError');
      },
    });
    await expect(wrapped.save()).rejects.toBeInstanceOf(StorageError);
    await expect(wrapped.save()).rejects.toMatchObject({ reason: 'quota' });
    expect(storageErrorMessage(new DOMException('blocked', 'SecurityError'))).toMatch(/privada/);
  });
});
