import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createAccount, deleteAccount, recordMovement, ValidationError } from '@akari/domain';
import { AkariDB } from '@data/db.js';
import { createCodec } from '@data/crypto/codec.js';
import { importDek } from '@data/crypto/keys.js';
import { createVault } from '@data/crypto/vault.js';
import { createRepositories } from '@data/repositories.js';

let db: AkariDB;
let repositories: ReturnType<typeof createRepositories>;

beforeEach(() => {
  db = new AkariDB(`test-${Math.random().toString(36).slice(2)}`);
  repositories = createRepositories(db);
});

afterEach(async () => {
  await db.delete();
});

describe('repositories', () => {
  it('crea cuentas y calcula saldos con movimientos', async () => {
    const account = await createAccount(repositories, {
      name: 'Diaria',
      type: 'personal',
      currency: 'EUR',
      initialBalanceMinor: 100000,
    });
    await recordMovement(repositories, {
      accountId: account.id,
      type: 'expense',
      amountMinor: 2500,
      date: '2026-11-10',
      concept: 'Cena',
      category: 'Ocio',
    });
    const movements = await repositories.movements.listByAccount(account.id);
    expect(movements).toHaveLength(1);
    expect(movements[0]?.amountMinor).toBe(2500);
  });

  it('rechaza movimientos de cuentas inexistentes', async () => {
    await expect(
      recordMovement(repositories, {
        accountId: 'no-existe',
        type: 'expense',
        amountMinor: 100,
        date: '2026-11-10',
        concept: 'X',
        category: 'Ocio',
      }),
    ).rejects.toBeInstanceOf(ValidationError);
    expect(await repositories.movements.list()).toHaveLength(0);
  });

  it('bloquea el borrado de cuentas con movimientos', async () => {
    const account = await createAccount(repositories, {
      name: 'Diaria',
      type: 'personal',
      currency: 'EUR',
      initialBalanceMinor: 1000,
    });
    await recordMovement(repositories, {
      accountId: account.id,
      type: 'expense',
      amountMinor: 100,
      date: '2026-11-10',
      concept: 'X',
      category: 'Ocio',
    });
    await expect(deleteAccount(repositories, account.id)).rejects.toThrow(/movimientos/);
  });

  it('devuelve ajustes por defecto y persiste cambios', async () => {
    expect((await repositories.settings.get()).onboardingCompleted).toBe(false);
    const updated = await repositories.settings.update({
      onboardingCompleted: true,
      theme: 'dark',
      displayName: 'Ana Ruiz',
    });
    expect(updated.onboardingCompleted).toBe(true);
    expect((await repositories.settings.get()).theme).toBe('dark');
    expect((await repositories.settings.get()).displayName).toBe('Ana Ruiz');
  });

  it('revierte las escrituras de una transacción fallida', async () => {
    await expect(
      repositories.transaction!(async () => {
        await repositories.accounts.put({
          id: 'acc-atomic',
          name: 'Atómica',
          type: 'personal',
          currency: 'EUR',
          initialBalanceMinor: 1000,
          includeInTotal: true,
          createdAt: '2026-11-10T00:00:00.000Z',
          updatedAt: '2026-11-10T00:00:00.000Z',
        });
        throw new Error('fallo simulado');
      }),
    ).rejects.toThrow('fallo simulado');
    expect(await repositories.accounts.list()).toHaveLength(0);
  });

  it('cifra las filas al escribir y las descifra al leer', async () => {
    const created = await createVault('contraseña-larga', { iterations: 10 });
    const codec = createCodec();
    codec.unlock(await importDek(created.dek));
    const encrypted = createRepositories(db, codec);

    await encrypted.accounts.put({
      id: 'acc-secret',
      name: 'Cuenta secreta',
      type: 'personal',
      currency: 'EUR',
      initialBalanceMinor: 9900,
      includeInTotal: true,
      createdAt: '2026-11-10T00:00:00.000Z',
      updatedAt: '2026-11-10T00:00:00.000Z',
    });

    const raw = await db.accounts.get('acc-secret');
    expect((raw as unknown as { __enc?: string })?.__enc).toBeTruthy();
    expect(JSON.stringify(raw)).not.toContain('Cuenta secreta');

    const listed = await encrypted.accounts.list();
    expect(listed[0]?.name).toBe('Cuenta secreta');
    expect(listed[0]?.initialBalanceMinor).toBe(9900);
  });

  it('mantiene la transacción viva al cifrar dentro de ella', async () => {
    const created = await createVault('contraseña-larga', { iterations: 10 });
    const codec = createCodec();
    codec.unlock(await importDek(created.dek));
    const encrypted = createRepositories(db, codec);

    await encrypted.transaction!(async () => {
      await encrypted.accounts.put({
        id: 'acc-1',
        name: 'Primera',
        type: 'personal',
        currency: 'EUR',
        initialBalanceMinor: 100,
        includeInTotal: true,
        createdAt: '2026-11-10T00:00:00.000Z',
        updatedAt: '2026-11-10T00:00:00.000Z',
      });
      await encrypted.settings.update({ onboardingCompleted: true });
    });

    expect(await encrypted.accounts.list()).toHaveLength(1);
    expect((await encrypted.settings.get()).onboardingCompleted).toBe(true);
  });

  it('guarda y borra límites de gasto por categoría', async () => {
    await repositories.categoryBudgets.put({
      id: 'budget-1',
      category: 'Ocio',
      amountMinor: 40000,
      currency: 'EUR',
      period: 'monthly',
      createdAt: '2026-11-01T00:00:00.000Z',
      updatedAt: '2026-11-01T00:00:00.000Z',
    });
    const listed = await repositories.categoryBudgets.list();
    expect(listed).toHaveLength(1);
    expect(listed[0]?.category).toBe('Ocio');
    expect((await repositories.categoryBudgets.get('budget-1'))?.amountMinor).toBe(40000);

    await repositories.categoryBudgets.delete('budget-1');
    expect(await repositories.categoryBudgets.list()).toHaveLength(0);
  });
});

describe('consultas ordenadas por índice', () => {
  const movement = (id: string, date: string, overrides: Partial<Record<string, unknown>> = {}) => ({
    id,
    accountId: 'acc-1',
    type: 'expense' as const,
    amountMinor: 100,
    currency: 'EUR',
    date,
    concept: `Movimiento ${id}`,
    category: 'Ocio',
    createdAt: `${date}T00:00:00.000Z`,
    ...overrides,
  });

  it('lista los movimientos de una cuenta por fecha descendente', async () => {
    await db.movements.bulkPut([
      movement('old', '2026-01-01'),
      movement('new', '2026-03-01'),
      movement('mid', '2026-02-01'),
      movement('other', '2026-04-01', { accountId: 'acc-2' }),
    ]);

    const listed = await repositories.movements.listByAccount('acc-1');
    expect(listed.map((item) => item.id)).toEqual(['new', 'mid', 'old']);
  });

  it('lista los gastos de un grupo por fecha descendente', async () => {
    await db.groupExpenses.bulkPut([
      {
        id: 'g-old',
        groupId: 'grp-1',
        payerMemberId: 'member-1',
        amountMinor: 100,
        currency: 'EUR',
        splitMode: 'equal',
        shares: [{ memberId: 'member-1', amountMinor: 100 }],
        date: '2026-01-01',
        concept: 'Viejo',
        createdAt: '2026-01-01T00:00:00.000Z',
      },
      {
        id: 'g-new',
        groupId: 'grp-1',
        payerMemberId: 'member-1',
        amountMinor: 100,
        currency: 'EUR',
        splitMode: 'equal',
        shares: [{ memberId: 'member-1', amountMinor: 100 }],
        date: '2026-03-01',
        concept: 'Nuevo',
        createdAt: '2026-03-01T00:00:00.000Z',
      },
      {
        id: 'g-other',
        groupId: 'grp-2',
        payerMemberId: 'member-1',
        amountMinor: 100,
        currency: 'EUR',
        splitMode: 'equal',
        shares: [{ memberId: 'member-1', amountMinor: 100 }],
        date: '2026-04-01',
        concept: 'Otro',
        createdAt: '2026-04-01T00:00:00.000Z',
      },
    ]);

    const listed = await repositories.groupExpenses.listByGroup('grp-1');
    expect(listed.map((item) => item.id)).toEqual(['g-new', 'g-old']);
  });

  it('lista solo los movimientos ligados a una recurrencia', async () => {
    await db.movements.bulkPut([
      movement('linked-old', '2026-01-01', { recurrenceId: 'rec-1' }),
      movement('linked-new', '2026-03-01', { recurrenceId: 'rec-1' }),
      movement('loose', '2026-02-01'),
    ]);

    const listed = await repositories.movements.listRecurrenceLinked();
    expect(listed.map((item) => item.id)).toEqual(['linked-new', 'linked-old']);
  });
});
