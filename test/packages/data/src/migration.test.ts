import Dexie from 'dexie';
import { afterEach, describe, expect, it } from 'vitest';
import { AkariDB } from '@data/db.js';

class LegacyDB extends Dexie {
  constructor(name: string) {
    super(name);
    this.version(1).stores({
      accounts: 'id, type, includeInTotal, archivedAt',
      movements: 'id, accountId, date, type, category, recurrenceId, installmentPlanId',
      recurrences: 'id, accountId, nextDate',
      installments: 'id, accountId',
      groups: 'id',
      groupExpenses: 'id, groupId, date',
      transfers: 'id, groupId, status',
      settings: 'id',
    });
  }
}

class V2DB extends Dexie {
  constructor(name: string) {
    super(name);
    this.version(1).stores({
      accounts: 'id, type, includeInTotal, archivedAt',
      movements: 'id, accountId, date, type, category, recurrenceId, installmentPlanId',
      recurrences: 'id, accountId, nextDate',
      installments: 'id, accountId',
      groups: 'id',
      groupExpenses: 'id, groupId, date',
      transfers: 'id, groupId, status',
      settings: 'id',
    });
    this.version(2).stores({
      accounts: 'id, type, includeInTotal, archivedAt',
      movements: 'id, accountId, date, type, category, recurrenceId, installmentPlanId, [accountId+date]',
      recurrences: 'id, accountId, nextDate',
      installments: 'id, accountId',
      groups: 'id',
      groupExpenses: 'id, groupId, date, [groupId+date]',
      transfers: 'id, groupId, status',
      settings: 'id',
    });
  }
}

class V3DB extends Dexie {
  constructor(name: string) {
    super(name);
    this.version(1).stores({
      accounts: 'id, type, includeInTotal, archivedAt',
      movements: 'id, accountId, date, type, category, recurrenceId, installmentPlanId',
      recurrences: 'id, accountId, nextDate',
      installments: 'id, accountId',
      groups: 'id',
      groupExpenses: 'id, groupId, date',
      transfers: 'id, groupId, status',
      settings: 'id',
    });
    this.version(2).stores({
      accounts: 'id, type, includeInTotal, archivedAt',
      movements: 'id, accountId, date, type, category, recurrenceId, installmentPlanId, [accountId+date]',
      recurrences: 'id, accountId, nextDate',
      installments: 'id, accountId',
      groups: 'id',
      groupExpenses: 'id, groupId, date, [groupId+date]',
      transfers: 'id, groupId, status',
      settings: 'id',
    });
    this.version(3).stores({
      accounts: 'id, type, bankId, includeInTotal, archivedAt',
      movements: 'id, accountId, date, type, category, recurrenceId, installmentPlanId, [accountId+date]',
      recurrences: 'id, accountId, nextDate',
      installments: 'id, accountId',
      groups: 'id',
      groupExpenses: 'id, groupId, date, [groupId+date]',
      transfers: 'id, groupId, status',
      settings: 'id',
    });
  }
}

class V4DB extends V3DB {
  constructor(name: string) {
    super(name);
    this.version(4).stores({
      accounts: 'id, type, bankId, includeInTotal, archivedAt',
      movements:
        'id, accountId, date, type, category, recurrenceId, installmentPlanId, [accountId+date]',
      recurrences: 'id, accountId, nextDate',
      installments: 'id, accountId',
      groups: 'id',
      groupExpenses: 'id, groupId, date, [groupId+date]',
      transfers: 'id, groupId, status',
      settings: 'id',
      syncState: 'key, table, dirty, updatedAt',
      syncMeta: 'key',
    });
  }
}

class V6DB extends Dexie {
  constructor(name: string) {
    super(name);
    this.version(6).stores({
      accounts: 'id, type, bankId, includeInTotal, archivedAt',
      movements:
        'id, accountId, date, type, category, recurrenceId, installmentPlanId, [accountId+date]',
      recurrences: 'id, accountId, nextDate',
      installments: 'id, accountId',
      categoryBudgets: 'id, category, currency, period',
      categories: 'id, name, createdAt',
      groups: 'id',
      groupExpenses: 'id, groupId, date, [groupId+date]',
      transfers: 'id, groupId, status',
      settings: 'id',
      syncState: 'key, table, dirty, updatedAt',
      syncMeta: 'key',
    });
  }
}

let current: AkariDB | LegacyDB | V2DB | V3DB | V4DB | V6DB | null = null;

afterEach(async () => {
  if (current) {
    await current.delete();
    current = null;
  }
});

describe('migrations', () => {
  it('migra de v1 a v2 conservando los registros', async () => {
    const name = `migration-${Math.random().toString(36).slice(2)}`;
    const legacy = new LegacyDB(name);
    current = legacy;
    await legacy.table('accounts').put({
      id: 'acc-1',
      name: 'Antigua',
      type: 'personal',
      currency: 'EUR',
      initialBalanceMinor: 100,
      includeInTotal: true,
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    });
    await legacy.table('settings').put({
      id: 'app',
      theme: 'unknown',
      shellMode: 'legacy',
      onboardingCompleted: true,
      demoLoaded: false,
    });
    await legacy.table('movements').put({
      id: 'mov-1',
      accountId: 'acc-1',
      type: 'expense',
      amountMinor: 500,
      currency: 'EUR',
      date: '2026-01-02',
      concept: 'Cena',
      category: 'Ocio',
      createdAt: '2026-01-02T00:00:00.000Z',
    });
    legacy.close();

    const migrated = new AkariDB(name);
    current = migrated;
    const accounts = await migrated.accounts.toArray();
    expect(accounts).toHaveLength(1);
    expect(accounts[0]?.name).toBe('Antigua');
    const settings = await migrated.settings.get('app');
    expect(settings?.theme).toBe('system');
    expect(settings?.shellMode).toBe('sidebar');
    const movements = await migrated.movements.toArray();
    expect(movements).toHaveLength(1);
    expect(movements[0]?.concept).toBe('Cena');
    expect(movements[0]?.memberId).toBeNull();
    expect(migrated.verno).toBe(9);
  });

  it('migra de v2 a v3 sin reescribir cuentas ni movimientos', async () => {
    const name = `migration-v3-${Math.random().toString(36).slice(2)}`;
    const legacy = new V2DB(name);
    current = legacy;
    await legacy.table('accounts').put({
      id: 'acc-1',
      name: 'Antigua',
      type: 'personal',
      currency: 'EUR',
      initialBalanceMinor: 100,
      includeInTotal: true,
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    });
    await legacy.table('movements').put({
      id: 'mov-1',
      accountId: 'acc-1',
      type: 'expense',
      amountMinor: 25,
      currency: 'EUR',
      date: '2026-01-02',
      concept: 'Café',
      category: 'Alimentación',
      createdAt: '2026-01-02T00:00:00.000Z',
    });
    legacy.close();

    const migrated = new AkariDB(name);
    current = migrated;
    const accounts = await migrated.accounts.toArray();
    const movements = await migrated.movements.toArray();
    expect(accounts).toHaveLength(1);
    expect(accounts[0]?.name).toBe('Antigua');
    expect(accounts[0]?.bankId).toBeUndefined();
    expect(movements).toHaveLength(1);
    expect(movements[0]?.concept).toBe('Café');
    expect(movements[0]?.memberId).toBeNull();
    expect(migrated.verno).toBe(9);
  });

  it('migra de v3 a v4 conservando los datos y crea el estado de sincronización', async () => {
    const name = `migration-v4-${Math.random().toString(36).slice(2)}`;
    const legacy = new V3DB(name);
    current = legacy;
    await legacy.table('accounts').put({
      id: 'acc-1',
      name: 'Antigua',
      type: 'personal',
      currency: 'EUR',
      initialBalanceMinor: 100,
      includeInTotal: true,
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    });
    legacy.close();

    const migrated = new AkariDB(name);
    current = migrated;
    expect(await migrated.accounts.count()).toBe(1);
    expect(await migrated.syncState.count()).toBe(0);
    expect(await migrated.syncMeta.count()).toBe(0);
    expect(migrated.verno).toBe(9);
  });

  it('migra de v4 a v5 creando los límites sin tocar los datos', async () => {
    const name = `migration-v5-${Math.random().toString(36).slice(2)}`;
    const legacy = new V4DB(name);
    current = legacy;
    await legacy.table('accounts').put({
      id: 'acc-1',
      name: 'Antigua',
      type: 'personal',
      currency: 'EUR',
      initialBalanceMinor: 100,
      includeInTotal: true,
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    });
    legacy.close();

    const migrated = new AkariDB(name);
    current = migrated;
    expect(await migrated.accounts.count()).toBe(1);
    expect(await migrated.categoryBudgets.count()).toBe(0);
    expect(migrated.verno).toBe(9);
  });

  it('migra de v6 a v9 conservando las filas, añade la bóveda, los contactos y las partidas vacías y devuelve la navegación al lateral', async () => {
    const name = `migration-v7-${Math.random().toString(36).slice(2)}`;
    const legacy = new V6DB(name);
    current = legacy;
    await legacy.table('accounts').put({
      id: 'acc-1',
      name: 'Cuenta v6',
      type: 'personal',
      currency: 'EUR',
      initialBalanceMinor: 2500,
      includeInTotal: true,
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    });
    await legacy.table('movements').put({
      id: 'mov-1',
      accountId: 'acc-1',
      type: 'expense',
      amountMinor: 900,
      currency: 'EUR',
      date: '2026-01-02',
      concept: 'Cena v6',
      category: 'Ocio',
      createdAt: '2026-01-02T00:00:00.000Z',
    });
    await legacy.table('settings').put({
      id: 'app',
      theme: 'dark',
      shellMode: 'header',
      onboardingCompleted: true,
      demoLoaded: false,
    });
    legacy.close();

    const migrated = new AkariDB(name);
    current = migrated;
    expect(migrated.verno).toBe(9);
    expect((await migrated.accounts.get('acc-1'))?.name).toBe('Cuenta v6');
    expect((await migrated.movements.get('mov-1'))?.concept).toBe('Cena v6');
    expect(await migrated.vault.count()).toBe(0);
    expect(await migrated.contacts.count()).toBe(0);
    expect(await migrated.plannedMovements.count()).toBe(0);
    const settings = await migrated.settings.get('app');
    expect(settings?.shellMode).toBe('sidebar');
    expect(settings?.theme).toBe('dark');
    expect(await migrated.accounts.count()).toBe(1);
  });
});
