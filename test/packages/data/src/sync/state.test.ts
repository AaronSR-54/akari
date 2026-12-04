import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { defaultCategories, type Account } from '@akari/domain';
import { AkariDB } from '@data/db.js';
import { bootstrapLocalState, hasLocalData } from '@data/sync/state.js';

let db: AkariDB;

beforeEach(() => {
  db = new AkariDB(`state-${Math.random().toString(36).slice(2)}`);
});

afterEach(async () => {
  await db.delete();
});

function account(id: string): Account {
  const now = '2026-11-29T10:00:00.000Z';
  return {
    id,
    name: id,
    type: 'personal',
    currency: 'EUR',
    initialBalanceMinor: 0,
    includeInTotal: true,
    createdAt: now,
    updatedAt: now,
  };
}

describe('datos propios', () => {
  it('ignora la demo y el catálogo de categorías de fábrica', async () => {
    await db.categories.bulkPut(defaultCategories);
    await db.accounts.put(account('demo-acc-day'));

    expect(await hasLocalData(db)).toBe(false);
  });

  it('detecta cuentas creadas por la persona', async () => {
    await db.categories.bulkPut(defaultCategories);
    await db.accounts.put(account('acc_daily'));

    expect(await hasLocalData(db)).toBe(true);
  });

  it('detecta categorías propias aunque no haya cuentas', async () => {
    await db.categories.bulkPut(defaultCategories);
    await db.categories.put({
      id: 'cat_pets',
      name: 'Mascotas',
      color: 'amber',
      createdAt: '2026-11-29T10:00:00.000Z',
      updatedAt: '2026-11-29T10:00:00.000Z',
    });

    expect(await hasLocalData(db)).toBe(true);
  });

  it('no marca las entidades de demo como pendientes de subir', async () => {
    await db.accounts.put(account('demo-acc-day'));
    await db.accounts.put(account('acc_daily'));

    const marked = await bootstrapLocalState(db);

    expect(marked).toBe(1);
    expect(await db.syncState.get('accounts:demo-acc-day')).toBeUndefined();
    expect(await db.syncState.get('accounts:acc_daily')).toBeTruthy();
  });
});
