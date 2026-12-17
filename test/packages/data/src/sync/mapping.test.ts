import { describe, expect, it } from 'vitest';
import type {
  Account,
  CategoryBudget,
  Group,
  GroupExpense,
  InstallmentPlan,
  Movement,
  PlannedMovement,
  Recurrence,
  Transfer,
} from '@akari/domain';
import { fromRemoteRow, toRemoteRow } from '@data/sync/mapping.js';
import type { CloudRow } from '@data/sync/types.js';

const now = '2026-11-26T10:00:00.000Z';

const account: Account = {
  id: 'acc_1',
  name: 'Diaria',
  type: 'personal',
  currency: 'EUR',
  initialBalanceMinor: 123456,
  taeBps: 250,
  bankId: 'santander',
  includeInTotal: true,
  members: [{ id: 'mem_1', name: 'Ana', role: 'admin' }],
  archivedAt: null,
  createdAt: now,
  updatedAt: now,
};

const movement: Movement = {
  id: 'mov_1',
  accountId: 'acc_1',
  type: 'expense',
  amountMinor: 2599,
  currency: 'EUR',
  date: '2026-11-20',
  concept: 'Cena',
  category: 'Ocio',
  note: 'Con Ana',
  memberId: 'mem_1',
  createdAt: now,
};

const planned: PlannedMovement = {
  id: 'pln_1',
  accountId: 'acc_1',
  type: 'income',
  amountMinor: 50000,
  currency: 'EUR',
  date: '2026-12-15',
  concept: 'Devolución',
  category: 'Ingresos',
  note: 'Hacienda',
  createdAt: now,
};

const recurrence: Recurrence = {
  id: 'rec_1',
  accountId: 'acc_1',
  type: 'expense',
  amountMinor: 999,
  currency: 'EUR',
  concept: 'Streaming',
  category: 'Suscripciones',
  frequency: 'monthly',
  nextDate: '2026-12-01',
  endDate: null,
  createdAt: now,
};

const plan: InstallmentPlan = {
  id: 'ins_1',
  accountId: 'acc_1',
  concept: 'Portátil',
  totalMinor: 120000,
  currency: 'EUR',
  installments: 12,
  paidInstallments: 3,
  firstDueDate: '2026-01-15',
  frequency: 'monthly',
  createdAt: now,
};

const budget: CategoryBudget = {
  id: 'budget_1',
  category: 'Ocio',
  amountMinor: 40000,
  currency: 'EUR',
  period: 'monthly',
  createdAt: now,
  updatedAt: now,
};

const group: Group = {
  id: 'grp_1',  name: 'Piso',
  currency: 'EUR',
  members: [{ id: 'mem_1', name: 'Ana', role: 'admin' }],
  settlementAccountId: 'acc_1',
  createdAt: now,
  updatedAt: now,
};

const groupExpense: GroupExpense = {
  id: 'gex_1',
  groupId: 'grp_1',
  payerMemberId: 'mem_1',
  amountMinor: 4500,
  currency: 'EUR',
  originalAmountMinor: 4500,
  originalCurrency: 'EUR',
  exchangeRate: null,
  accountId: 'acc_1',
  splitMode: 'equal',
  shares: [{ memberId: 'mem_1', amountMinor: 2250 }],
  date: '2026-11-21',
  concept: 'Cena',
  category: 'Ocio',
  createdAt: now,
};

const transfer: Transfer = {
  id: 'trf_1',
  groupId: 'grp_1',
  fromMemberId: 'mem_1',
  toMemberId: 'mem_2',
  amountMinor: 2250,
  currency: 'EUR',
  status: 'pending',
  settledAt: null,
  createdAt: now,
};

function remote(entity: Record<string, unknown>): CloudRow {
  return { ...entity, user_id: 'user-1', updated_at: now, deleted_at: null } as CloudRow;
}

describe('mapeo de sincronización', () => {
  it('conserva todos los campos de una cuenta', () => {
    const row = remote(toRemoteRow('accounts', account));
    expect(row.initial_balance_minor).toBe(123456);
    expect(row.bank_id).toBe('santander');
    expect(fromRemoteRow('accounts', row)).toEqual(
      expect.objectContaining({
        id: 'acc_1',
        initialBalanceMinor: 123456,
        taeBps: 250,
        bankId: 'santander',
        includeInTotal: true,
      }),
    );
  });

  it('conserva movimientos, recurrencias y planes', () => {
    expect(fromRemoteRow('movements', remote(toRemoteRow('movements', movement)))).toEqual(
      movement,
    );
    expect(fromRemoteRow('recurrences', remote(toRemoteRow('recurrences', recurrence)))).toEqual(
      recurrence,
    );
    expect(fromRemoteRow('installments', remote(toRemoteRow('installments', plan)))).toEqual(plan);
    expect(fromRemoteRow('categoryBudgets', remote(toRemoteRow('categoryBudgets', budget)))).toEqual(
      budget,
    );
    expect(
      fromRemoteRow('plannedMovements', remote(toRemoteRow('plannedMovements', planned))),
    ).toEqual(planned);
  });

  it('sincroniza la categoría de un plan de plazos', () => {
    const withCategory = { ...plan, category: 'Compras' };
    const row = remote(toRemoteRow('installments', withCategory));
    expect(row.category).toBe('Compras');
    expect(fromRemoteRow('installments', row)).toEqual(withCategory);
  });

  it('sincroniza la finalización de un plan de plazos', () => {
    const finished = { ...plan, finishedAt: '2026-11-29' };
    expect(fromRemoteRow('installments', remote(toRemoteRow('installments', finished)))).toEqual(
      finished,
    );
  });

  it('sincroniza la entrada, el pago final y el capital de un plan', () => {
    const custom = {
      ...plan,
      downPaymentMinor: 30000,
      finalPaymentMinor: 40000,
      principalMinor: 110000,
      lastDueDate: '2027-02-10',
    };
    const row = remote(toRemoteRow('installments', custom));
    expect(row.down_payment_minor).toBe(30000);
    expect(row.final_payment_minor).toBe(40000);
    expect(row.principal_minor).toBe(110000);
    expect(row.last_due_date).toBe('2027-02-10');
    expect(fromRemoteRow('installments', row)).toEqual(custom);
  });

  it('tolera filas antiguas sin entrada, pago final ni capital', () => {
    const row = remote(toRemoteRow('installments', plan));
    delete row.down_payment_minor;
    delete row.final_payment_minor;
    delete row.principal_minor;
    delete row.last_due_date;
    delete row.category;
    expect(fromRemoteRow('installments', row)).toEqual(plan);
  });

  it('sincroniza el estado de pausa de una recurrencia', () => {
    const paused = { ...recurrence, paused: true };
    const row = remote(toRemoteRow('recurrences', paused));
    expect(row.paused).toBe(true);
    expect(fromRemoteRow('recurrences', row)).toEqual(paused);
    expect(fromRemoteRow('recurrences', remote(toRemoteRow('recurrences', recurrence)))).toEqual(
      recurrence,
    );
  });

  it('sincroniza el histórico de importe y frecuencia de una recurrencia', () => {
    const withHistory = {
      ...recurrence,
      rateHistory: [
        { effectiveMonth: '2026-11', amountMinor: 999, frequency: 'monthly' as const },
        { effectiveMonth: '2027-01', amountMinor: 1199, frequency: 'monthly' as const },
      ],
    };
    const row = remote(toRemoteRow('recurrences', withHistory));
    expect(row.rate_history).toEqual(withHistory.rateHistory);
    expect(fromRemoteRow('recurrences', row)).toEqual(withHistory);
    expect(remote(toRemoteRow('recurrences', recurrence)).rate_history).toEqual([]);
  });

  it('conserva grupos, gastos y transferencias con sus repartos', () => {
    expect(fromRemoteRow('groups', remote(toRemoteRow('groups', group)))).toEqual(group);
    expect(
      fromRemoteRow('groupExpenses', remote(toRemoteRow('groupExpenses', groupExpense))),
    ).toEqual(groupExpense);
    expect(fromRemoteRow('transfers', remote(toRemoteRow('transfers', transfer)))).toEqual(
      transfer,
    );
  });

  it('sincroniza los anclajes de saldo de una cuenta', () => {
    const anchored: Account = {
      ...account,
      balanceAnchors: [{ date: '2026-11-26', at: now, amountMinor: 50000 }],
    };
    const row = remote(toRemoteRow('accounts', anchored));
    expect(row.balance_anchors).toEqual([
      { date: '2026-11-26', at: now, amountMinor: 50000 },
    ]);
    expect(fromRemoteRow('accounts', row)).toEqual(anchored);
    expect(
      (fromRemoteRow('accounts', remote(toRemoteRow('accounts', account))) as Account).balanceAnchors,
    ).toBeUndefined();
  });

  it('tolera filas antiguas de cuentas sin anclajes de saldo', () => {
    const row = remote(toRemoteRow('accounts', account));
    delete row.balance_anchors;
    expect(fromRemoteRow('accounts', row)).toEqual(account);
  });

  it('normaliza valores nulos de la nube', () => {
    const row = remote(toRemoteRow('accounts', { ...account, taeBps: null, bankId: null }));
    const parsed = fromRemoteRow('accounts', row) as Account;
    expect(parsed.taeBps).toBeNull();
    expect(parsed.bankId).toBeNull();
  });
});
