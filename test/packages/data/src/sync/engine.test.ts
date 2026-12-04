import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createAccount, deleteAccount, type Account } from '@akari/domain';
import { AkariDB } from '@data/db.js';
import { createCodec } from '@data/crypto/codec.js';
import { importDek } from '@data/crypto/keys.js';
import { createVault } from '@data/crypto/vault.js';
import { discardDemoData, loadDemoDatabase } from '@data/lifecycle.js';
import { createRepositories } from '@data/repositories.js';
import { createSyncEngine, type SyncEngine } from '@data/sync/engine.js';
import {
  bootstrapLocalState,
  clearSyncedData,
  countPendingChanges,
  getSyncOwner,
  setSyncOwner,
} from '@data/sync/state.js';
import { createTrackedRepositories } from '@data/sync/tracked.js';
import type { CloudGateway, CloudRow, SyncTable } from '@data/sync/types.js';

class MemoryGateway implements CloudGateway {
  private rows = new Map<SyncTable, Map<string, CloudRow>>();

  constructor(private readonly clock: () => string) {}

  seed(table: SyncTable, row: CloudRow): void {
    this.table(table).set(row.id, { ...row, updated_at: row.updated_at ?? this.clock() });
  }

  get(table: SyncTable, id: string): CloudRow | undefined {
    return this.table(table).get(id);
  }

  count(table: SyncTable): number {
    return this.table(table).size;
  }

  async fetchAll(table: SyncTable): Promise<CloudRow[]> {
    return [...this.table(table).values()].map((row) => ({ ...row }));
  }

  async upsert(table: SyncTable, row: Record<string, unknown>): Promise<CloudRow> {
    const saved: CloudRow = {
      ...row,
      id: String(row.id),
      updated_at: this.clock(),
      deleted_at: null,
    };
    this.table(table).set(saved.id, saved);
    return saved;
  }

  async softDelete(table: SyncTable, id: string): Promise<CloudRow | null> {
    const existing = this.table(table).get(id);
    if (!existing) return null;
    const saved: CloudRow = { ...existing, deleted_at: this.clock(), updated_at: this.clock() };
    this.table(table).set(id, saved);
    return saved;
  }

  async deleteRows(table: SyncTable, ids: string[]): Promise<number> {
    let deleted = 0;
    for (const id of ids) {
      if (this.table(table).delete(id)) deleted += 1;
    }
    return deleted;
  }

  private table(name: SyncTable): Map<string, CloudRow> {
    let rows = this.rows.get(name);
    if (!rows) {
      rows = new Map();
      this.rows.set(name, rows);
    }
    return rows;
  }
}

let db: AkariDB;
let repositories: ReturnType<typeof createTrackedRepositories>;
let gateway: MemoryGateway;
let engine: SyncEngine;
let tick: number;

const clock = () => new Date(Date.UTC(2026, 0, 1) + tick++ * 1000).toISOString();

beforeEach(() => {
  tick = 0;
  db = new AkariDB(`sync-test-${Math.random().toString(36).slice(2)}`);
  repositories = createTrackedRepositories(createRepositories(db), db);
  gateway = new MemoryGateway(clock);
  engine = createSyncEngine({ db, gateway, now: clock });
});

afterEach(async () => {
  await db.delete();
});

async function newAccount(name = 'Diaria') {
  return createAccount(repositories, {
    name,
    type: 'personal',
    currency: 'EUR',
    initialBalanceMinor: 100000,
  });
}

function demoAccount(id = 'demo-acc-day'): Account {
  const now = clock();
  return {
    id,
    name: 'Cuenta de ejemplo',
    type: 'personal',
    currency: 'EUR',
    initialBalanceMinor: 0,
    includeInTotal: true,
    createdAt: now,
    updatedAt: now,
  };
}

describe('motor de sincronización', () => {
  it('sube los datos locales y los deja limpios', async () => {
    const account = await newAccount();
    expect(await countPendingChanges(db)).toBe(1);

    const result = await engine.sync();

    expect(result.pushed).toBe(1);
    expect(result.pending).toBe(0);
    expect(gateway.count('accounts')).toBe(1);
    expect(gateway.get('accounts', account.id)?.name).toBe('Diaria');
  });

  it('descarga filas remotas que no existen en local', async () => {
    gateway.seed('accounts', {
      id: 'acc_remote',
      name: 'Nube',
      type: 'personal',
      currency: 'EUR',
      initial_balance_minor: 5000,
      include_in_total: true,
      members: null,
      archived_at: null,
      created_at: clock(),
      updated_at: clock(),
      deleted_at: null,
    });

    const result = await engine.sync();

    expect(result.pulled).toBe(1);
    const account = await db.accounts.get('acc_remote');
    expect(account?.name).toBe('Nube');
    expect(account?.initialBalanceMinor).toBe(5000);
  });

  it('propaga un borrado local como borrado lógico remoto', async () => {
    const account = await newAccount();
    await bootstrapLocalState(db);
    await engine.sync();

    await deleteAccount(repositories, account.id);
    const result = await engine.sync();

    expect(result.pushed).toBe(1);
    expect(await db.accounts.get(account.id)).toBeUndefined();
    expect(gateway.get('accounts', account.id)?.deleted_at).toBeTruthy();
  });

  it('elimina en local las filas borradas en la nube', async () => {
    const account = await newAccount();
    await bootstrapLocalState(db);
    await engine.sync();

    await gateway.softDelete('accounts', account.id);
    const result = await engine.sync();

    expect(result.removed).toBe(1);
    expect(await db.accounts.get(account.id)).toBeUndefined();
  });

  it('prioriza un cambio local pendiente sobre el remoto', async () => {
    const account = await newAccount('Local');
    gateway.seed('accounts', {
      id: account.id,
      name: 'Remoto',
      type: 'personal',
      currency: 'EUR',
      initial_balance_minor: 100000,
      include_in_total: true,
      members: null,
      archived_at: null,
      created_at: clock(),
      updated_at: clock(),
      deleted_at: null,
    });

    await engine.sync();

    expect(gateway.get('accounts', account.id)?.name).toBe('Local');
    expect((await db.accounts.get(account.id))?.name).toBe('Local');
    expect(await countPendingChanges(db)).toBe(0);
  });

  it('bootstrap marca todas las filas existentes y descarta estados antiguos', async () => {
    const first = await newAccount('Primera');
    const second = await newAccount('Segunda');
    await db.syncState.put({
      key: 'accounts:fantasma',
      table: 'accounts',
      entityId: 'fantasma',
      updatedAt: clock(),
      deletedAt: null,
      dirty: 1,
    });

    const marked = await bootstrapLocalState(db);

    expect(marked).toBe(2);
    expect(await db.syncState.get('accounts:fantasma')).toBeUndefined();
    expect(await countPendingChanges(db)).toBe(2);
    expect(await db.syncState.get(`accounts:${first.id}`)).toBeTruthy();
    expect(await db.syncState.get(`accounts:${second.id}`)).toBeTruthy();
  });

  it('ignora y limpia las marcas de demo al subir', async () => {
    await db.accounts.put(demoAccount());
    await db.syncState.put({
      key: 'accounts:demo-acc-day',
      table: 'accounts',
      entityId: 'demo-acc-day',
      updatedAt: clock(),
      deletedAt: null,
      dirty: 1,
    });

    const result = await engine.sync();

    expect(result.pushed).toBe(0);
    expect(result.pending).toBe(0);
    expect(gateway.count('accounts')).toBe(0);
    expect(await db.syncState.get('accounts:demo-acc-day')).toBeUndefined();
  });

  it('ignora y elimina de la nube las filas de demo', async () => {
    gateway.seed('accounts', {
      id: 'demo-acc-day',
      name: 'Cuenta de ejemplo',
      type: 'personal',
      currency: 'EUR',
      initial_balance_minor: 0,
      include_in_total: true,
      created_at: clock(),
      updated_at: clock(),
      deleted_at: null,
    });

    const result = await engine.sync();

    expect(result.pulled).toBe(0);
    expect(await db.accounts.get('demo-acc-day')).toBeUndefined();
    expect(gateway.count('accounts')).toBe(0);
  });

  it('vincula un espacio con demo sin subir el seed y conserva lo propio', async () => {
    await loadDemoDatabase(db, new Date('2026-11-15T12:00:00.000Z'));
    const own = await newAccount('Propia');

    await discardDemoData(db);
    await bootstrapLocalState(db);
    await engine.sync();

    expect(await db.accounts.get('demo-acc-day')).toBeUndefined();
    expect(gateway.get('accounts', 'demo-acc-day')).toBeUndefined();
    expect(gateway.get('accounts', own.id)?.name).toBe('Propia');
    expect(gateway.count('accounts')).toBe(1);
    expect(gateway.count('movements')).toBe(0);
    expect(gateway.count('groups')).toBe(0);
    expect(gateway.count('groupExpenses')).toBe(0);
    expect(gateway.count('transfers')).toBe(0);
  });

  it('guarda el propietario del espacio local', async () => {
    expect(await getSyncOwner(db)).toBeNull();
    await setSyncOwner(db, 'user-1');
    expect(await getSyncOwner(db)).toBe('user-1');
  });
});

describe('motor de sincronización con espacio cifrado', () => {
  async function encryptedSetup() {
    const database = new AkariDB(`sync-crypto-${Math.random().toString(36).slice(2)}`);
    const created = await createVault('contraseña-larga', { iterations: 10 });
    const codec = createCodec();
    codec.unlock(await importDek(created.dek));
    const encryptedRepositories = createTrackedRepositories(
      createRepositories(database, codec),
      database,
    );
    const memory = new MemoryGateway(clock);
    const encryptedEngine = createSyncEngine({
      db: database,
      gateway: memory,
      codec,
      now: clock,
    });
    return { database, codec, repositories: encryptedRepositories, gateway: memory, engine: encryptedEngine };
  }

  it('sube los datos descifrados y guarda las filas locales cifradas', async () => {
    const setup = await encryptedSetup();
    try {
      const account = await createAccount(setup.repositories, {
        name: 'Cuenta cifrada',
        type: 'personal',
        currency: 'EUR',
        initialBalanceMinor: 4200,
      });

      const raw = await setup.database.accounts.get(account.id);
      expect(JSON.stringify(raw)).not.toContain('Cuenta cifrada');

      const result = await setup.engine.sync();
      expect(result.pushed).toBe(1);
      expect(setup.gateway.get('accounts', account.id)?.name).toBe('Cuenta cifrada');
    } finally {
      await setup.database.delete();
    }
  });

  it('cifra en local las filas que llegan de la nube', async () => {
    const setup = await encryptedSetup();
    try {
      setup.gateway.seed('accounts', {
        id: 'acc-remote',
        name: 'Desde la nube',
        type: 'personal',
        currency: 'EUR',
        initial_balance_minor: 900,
        include_in_total: true,
        members: null,
        archived_at: null,
        created_at: clock(),
        updated_at: clock(),
        deleted_at: null,
      });

      const result = await setup.engine.sync();
      expect(result.pulled).toBe(1);

      const raw = await setup.database.accounts.get('acc-remote');
      expect(JSON.stringify(raw)).not.toContain('Desde la nube');
      expect((await setup.repositories.accounts.get('acc-remote'))?.initialBalanceMinor).toBe(900);
    } finally {
      await setup.database.delete();
    }
  });

  it('bootstrap y borrado de datos sincronizados funcionan con sobres', async () => {
    const setup = await encryptedSetup();
    try {
      await createAccount(setup.repositories, {
        name: 'Propia',
        type: 'personal',
        currency: 'EUR',
        initialBalanceMinor: 100,
      });

      expect(await bootstrapLocalState(setup.database)).toBe(1);
      expect(await countPendingChanges(setup.database)).toBe(1);

      await clearSyncedData(setup.database);
      expect(await setup.database.accounts.count()).toBe(0);
      expect(await countPendingChanges(setup.database)).toBe(0);
    } finally {
      await setup.database.delete();
    }
  });
});
