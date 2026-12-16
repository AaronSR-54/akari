import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { AkariDB } from '@data/db.js';
import { backupToJson, exportBackup, importBackup, validateBackup } from '@data/backup.js';
import { createCodec } from '@data/crypto/codec.js';
import { importDek } from '@data/crypto/keys.js';
import { createDeviceVault } from '@data/crypto/vault.js';
import { createRepositories } from '@data/repositories.js';
import { seedDemoData } from '@data/seed.js';

let db: AkariDB;

beforeEach(() => {
  db = new AkariDB(`backup-${Math.random().toString(36).slice(2)}`);
});

afterEach(async () => {
  await db.delete();
});

describe('backup', () => {
  it('exporta e importa una copia completa', async () => {
    const repositories = createRepositories(db);
    await seedDemoData(repositories, new Date('2026-11-15T12:00:00.000Z'));
    await repositories.categoryBudgets.put({
      id: 'budget-backup',
      category: 'Ocio',
      amountMinor: 40000,
      currency: 'EUR',
      period: 'monthly',
      createdAt: '2026-11-15T12:00:00.000Z',
      updatedAt: '2026-11-15T12:00:00.000Z',
    });
    await repositories.plannedMovements.put({
      id: 'planned-backup',
      accountId: 'demo-acc-day',
      type: 'income',
      amountMinor: 50000,
      currency: 'EUR',
      date: '2026-11-28',
      concept: 'Devolución',
      category: 'Ingresos',
      createdAt: '2026-11-15T12:00:00.000Z',
    });
    await repositories.contacts.put({
      id: 'contact-backup',
      name: 'Ana',
      inviteCode: '1234-5678',
      status: 'pending',
      source: 'code',
      createdAt: '2026-11-15T12:00:00.000Z',
      updatedAt: '2026-11-15T12:00:00.000Z',
    });
    const before = await db.accounts.count();
    const backup = await exportBackup(db);
    expect(backup.warning.encrypted).toBe(false);
    expect(backup.warning.message).toMatch(/NO está cifrada/);
    expect(backup.schemaVersion).toBe(9);

    await db.accounts.clear();
    await db.categoryBudgets.clear();
    await db.plannedMovements.clear();
    await db.contacts.clear();
    const result = await importBackup(db, JSON.parse(backupToJson(backup)));
    expect(result.imported).toBeGreaterThan(0);
    expect(await db.accounts.count()).toBe(before);
    expect((await db.categoryBudgets.get('budget-backup'))?.amountMinor).toBe(40000);
    expect((await db.plannedMovements.get('planned-backup'))?.concept).toBe('Devolución');
    expect((await repositories.contacts.get('contact-backup'))?.name).toBe('Ana');
    const joint = await db.movements.get('demo-mov-joint-groceries');
    expect(joint?.memberId).toBe('demo-mem-ana');
  });

  it('exporta datos descifrados e importa filas cifradas con un códec desbloqueado', async () => {
    const created = await createDeviceVault();
    const codec = createCodec();
    codec.unlock(await importDek(created.dek));
    const repositories = createRepositories(db, codec);
    await repositories.accounts.put({
      id: 'acc-enc',
      name: 'Cuenta cifrada',
      type: 'personal',
      currency: 'EUR',
      initialBalanceMinor: 12300,
      includeInTotal: true,
      createdAt: '2026-11-10T00:00:00.000Z',
      updatedAt: '2026-11-10T00:00:00.000Z',
    });

    const backup = await exportBackup(db, codec);
    expect((backup.data.accounts[0] as { name: string }).name).toBe('Cuenta cifrada');

    await db.accounts.clear();
    await importBackup(db, backup, codec);
    const raw = await db.accounts.get('acc-enc');
    expect((raw as unknown as { __enc?: string })?.__enc).toBeTruthy();
    expect(JSON.stringify(raw)).not.toContain('Cuenta cifrada');
    expect((await repositories.accounts.get('acc-enc'))?.initialBalanceMinor).toBe(12300);
  });

  it('importa copias v2 sin autor en los movimientos', async () => {
    const legacy = {
      app: 'akari',
      schemaVersion: 2,
      exportedAt: '2026-11-20T00:00:00.000Z',
      warning: { encrypted: false, message: 'sin cifrar' },
      data: {
        accounts: [],
        movements: [
          {
            id: 'mov-legacy',
            accountId: 'acc-legacy',
            type: 'expense',
            amountMinor: 500,
            currency: 'EUR',
            date: '2026-11-10',
            concept: 'Antiguo',
            category: 'Ocio',
            createdAt: '2026-11-10T00:00:00.000Z',
          },
        ],
        recurrences: [],
        installments: [],
        groups: [],
        groupExpenses: [],
        transfers: [],
        settings: [],
      },
    };
    await importBackup(db, legacy);
    const movement = await db.movements.get('mov-legacy');
    expect(movement?.concept).toBe('Antiguo');
    expect(movement?.memberId).toBeUndefined();
    expect(await db.plannedMovements.count()).toBe(0);
  });

  it('conserva anclajes de saldo al copiar y restaura copias antiguas sin ellos', async () => {
    const repositories = createRepositories(db);
    await repositories.accounts.put({
      id: 'acc-anchor',
      name: 'Cuenta anclada',
      type: 'personal',
      currency: 'EUR',
      initialBalanceMinor: 100000,
      includeInTotal: true,
      balanceAnchors: [
        { date: '2026-11-10', at: '2026-11-10T12:00:00.000Z', amountMinor: 50000 },
      ],
      createdAt: '2026-11-01T00:00:00.000Z',
      updatedAt: '2026-11-10T12:00:00.000Z',
    });
    const backup = await exportBackup(db);
    await db.accounts.clear();
    await importBackup(db, JSON.parse(backupToJson(backup)));
    expect((await repositories.accounts.get('acc-anchor'))?.balanceAnchors).toEqual([
      { date: '2026-11-10', at: '2026-11-10T12:00:00.000Z', amountMinor: 50000 },
    ]);

    await db.accounts.clear();
    await importBackup(db, {
      app: 'akari',
      schemaVersion: 2,
      exportedAt: '2026-11-20T00:00:00.000Z',
      warning: { encrypted: false, message: 'sin cifrar' },
      data: {
        accounts: [
          {
            id: 'acc-legacy',
            name: 'Cuenta antigua',
            type: 'personal',
            currency: 'EUR',
            initialBalanceMinor: 100000,
            includeInTotal: true,
            createdAt: '2026-01-01T00:00:00.000Z',
            updatedAt: '2026-01-01T00:00:00.000Z',
          },
        ],
        movements: [],
        recurrences: [],
        installments: [],
        groups: [],
        groupExpenses: [],
        transfers: [],
        settings: [],
      },
    });
    const old = await repositories.accounts.get('acc-legacy');
    expect(old?.name).toBe('Cuenta antigua');
    expect(old?.balanceAnchors).toBeUndefined();
  });

  it('rechaza versiones y secciones inválidas sin tocar los datos', async () => {
    const repositories = createRepositories(db);
    await seedDemoData(repositories, new Date('2026-11-15T12:00:00.000Z'));
    const before = await db.accounts.count();

    await expect(importBackup(db, { app: 'otra', schemaVersion: 1, data: {} })).rejects.toThrow(
      /akari/,
    );
    await expect(
      importBackup(db, { app: 'akari', schemaVersion: 99, data: {} }),
    ).rejects.toThrow(/esquema/);
    expect(await db.accounts.count()).toBe(before);
  });

  it('valida que todas las secciones existan', () => {
    expect(() =>
      validateBackup({
        app: 'akari',
        schemaVersion: 2,
        data: { accounts: [] },
      }),
    ).toThrow(/movements/);
  });

  it('normaliza a other un bankId desconocido al importar una copia', async () => {
    const backup = {
      app: 'akari' as const,
      schemaVersion: 2,
      exportedAt: new Date().toISOString(),
      warning: { encrypted: false as const, message: 'copia sin cifrar' },
      data: {
        accounts: [
          {
            id: 'acc-vieja',
            name: 'Cuenta vieja',
            type: 'personal',
            currency: 'EUR',
            initialBalanceMinor: 100,
            includeInTotal: true,
            bankId: 'banco-inventado',
            createdAt: '2026-01-01T00:00:00.000Z',
            updatedAt: '2026-01-01T00:00:00.000Z',
          },
        ],
        movements: [],
        recurrences: [],
        installments: [],
        groups: [],
        groupExpenses: [],
        transfers: [],
        settings: [],
      },
    };

    const validated = validateBackup(backup);
    expect((validated.data.accounts[0] as { bankId: string }).bankId).toBe('other');
    expect((await importBackup(db, backup)).imported).toBe(1);
    expect((await db.accounts.get('acc-vieja'))?.bankId).toBe('other');
  });
});
