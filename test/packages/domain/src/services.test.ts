import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  calculateAccountBalance,
  createAccount,
  createCategory,
  createCategoryBudget,
  createContact,
  createContactInviteToken,
  createGroup,
  createInstallmentPlan,
  createPlannedMovement,
  createRecurrence,
  addGroupExpense,
  addGroupMember,
  budgetPeriodStart,
  budgetSummary,
  buildGroupExpenseFromForm,
  categoryBudgetStatus,
  categoryTotals,
  deleteCategory,
  deleteCategoryBudget,
  deleteContact,
  deleteCsvImportLink,
  deleteCsvImportProfile,
  deleteInstallmentPlan,
  deletePlannedMovement,
  deleteRecurrence,
  finishInstallmentPlan,
  generateContactCode,
  getGroupSummary,
  getOverview,
  importMovements,
  installmentAmounts,
  installmentProgress,
  isContactCode,
  nextInstallment,
  normalizeLimitAmount,
  NotFoundError,
  payRecurrence,
  paymentMovementId,
  plannedMovementMoveId,
  parseContactInvite,
  periodRange,
  recordMovement,
  registerDuePayments,
  registerInstallment,
  reopenInstallmentPlan,
  saveCsvImportLink,
  saveCsvImportProfile,
  settleTransfer,
  settlePlannedMovement,
  setRecurrencePaused,
  topExpenses,
  updateAccount,
  updateCategoryBudget,
  updateCategoryColor,
  updateGroupExpense,
  updateGroupMemberAccount,
  updateGroupMemberIncome,
  updateGroupMemberRecurrenceSelection,
  updateGroupRole,
  updateInstallmentPlan,
  updateInstallmentPlanFirstDueDate,
  updatePlannedMovement,
  updateProfileName,
  updateProfilePreferences,
  updateRecurrence,
  unsettlePlannedMovement,
  ValidationError,
  type BankId,
  type Category,
  type CategoryBudget,
  type Contact,
  type CsvImportRow,
  type CsvMapping,
  type Group,
  type InstallmentPlan,
  type Movement,
  type PlannedMovement,
  type Recurrence,
  type Repositories,
  type Settings,
  type Transfer,
  type Account,
  type GroupExpense,
} from '@domain/index.js';

// Los casos de uso leen el reloj real para decidir qué cuotas ya vencieron.
// Fijamos la fecha para que la suite no dependa del día en que se ejecute.
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-11-29T12:00:00'));
});

afterEach(() => {
  vi.useRealTimers();
});

function memoryRepositories() {
  const accounts = new Map<string, Account>();
  const movements = new Map<string, Movement>();
  const plannedMovements = new Map<string, PlannedMovement>();
  const recurrences = new Map<string, Recurrence>();
  const installments = new Map<string, InstallmentPlan>();
  const groups = new Map<string, Group>();
  const groupExpenses = new Map<string, GroupExpense>();
  const transfers = new Map<string, Transfer>();
  const categoryBudgets = new Map<string, CategoryBudget>();
  const categories = new Map<string, Category>();
  const contacts = new Map<string, Contact>();
  let settings: Settings = {
    id: 'app',
    theme: 'system',
    shellMode: 'sidebar',
    onboardingCompleted: false,
    demoLoaded: false,
  };

  const repositories: Repositories = {
    accounts: {
      list: async () => [...accounts.values()],
      get: async (id) => accounts.get(id),
      put: async (account) => void accounts.set(account.id, account),
      delete: async (id) => void accounts.delete(id),
    },
    movements: {
      list: async () => [...movements.values()],
      listByAccount: async (accountId) =>
        [...movements.values()].filter((movement) => movement.accountId === accountId),
      get: async (id) => movements.get(id),
      put: async (movement) => void movements.set(movement.id, movement),
      delete: async (id) => void movements.delete(id),
    },
    plannedMovements: {
      list: async () => [...plannedMovements.values()],
      listByAccount: async (accountId) =>
        [...plannedMovements.values()].filter((planned) => planned.accountId === accountId),
      get: async (id) => plannedMovements.get(id),
      put: async (planned) => void plannedMovements.set(planned.id, planned),
      delete: async (id) => void plannedMovements.delete(id),
    },
    recurrences: {
      list: async () => [...recurrences.values()],
      get: async (id) => recurrences.get(id),
      put: async (recurrence) => void recurrences.set(recurrence.id, recurrence),
      delete: async (id) => void recurrences.delete(id),
    },
    installments: {
      list: async () => [...installments.values()],
      listByAccount: async (accountId) =>
        [...installments.values()].filter((plan) => plan.accountId === accountId),
      get: async (id) => installments.get(id),
      put: async (plan) => void installments.set(plan.id, plan),
      delete: async (id) => void installments.delete(id),
    },
    groups: {
      list: async () => [...groups.values()],
      get: async (id) => groups.get(id),
      put: async (group) => void groups.set(group.id, group),
      delete: async (id) => void groups.delete(id),
    },
    groupExpenses: {
      list: async () => [...groupExpenses.values()],
      listByGroup: async (groupId) =>
        [...groupExpenses.values()].filter((expense) => expense.groupId === groupId),
      get: async (id) => groupExpenses.get(id),
      put: async (expense) => void groupExpenses.set(expense.id, expense),
      delete: async (id) => void groupExpenses.delete(id),
    },
    transfers: {
      list: async () => [...transfers.values()],
      listByGroup: async (groupId) =>
        [...transfers.values()].filter((transfer) => transfer.groupId === groupId),
      put: async (transfer) => void transfers.set(transfer.id, transfer),
      delete: async (id) => void transfers.delete(id),
    },
    settings: {
      get: async () => settings,
      update: async (patch) => {
        settings = { ...settings, ...patch, id: 'app' };
        return settings;
      },
    },
    categoryBudgets: {
      list: async () => [...categoryBudgets.values()],
      get: async (id) => categoryBudgets.get(id),
      put: async (budget) => void categoryBudgets.set(budget.id, budget),
      delete: async (id) => void categoryBudgets.delete(id),
    },
    categories: {
      list: async () => [...categories.values()],
      get: async (id) => categories.get(id),
      put: async (category) => void categories.set(category.id, category),
      delete: async (id) => void categories.delete(id),
    },
    contacts: {
      list: async () => [...contacts.values()],
      get: async (id) => contacts.get(id),
      put: async (contact) => void contacts.set(contact.id, contact),
      delete: async (id) => void contacts.delete(id),
    },
  };

  return repositories;
}

describe('services', () => {
  it('valida el alta de cuenta y el saldo inicial', async () => {
    const repositories = memoryRepositories();
    await expect(
      createAccount(repositories, {
        name: ' ',
        type: 'personal',
        currency: 'EUR',
        initialBalanceMinor: 1000,
      }),
    ).rejects.toBeInstanceOf(ValidationError);
    await expect(
      createAccount(repositories, {
        name: 'Cuenta',
        type: 'personal',
        currency: 'EUR',
        initialBalanceMinor: 0,
      }),
    ).rejects.toThrow(/saldo inicial/);
    const account = await createAccount(repositories, {
      name: 'Cuenta',
      type: 'personal',
      currency: 'EUR',
      initialBalanceMinor: 1000,
    });
    expect(account.currency).toBe('EUR');
  });

  it('guarda el banco del catálogo, rechaza uno desconocido y permite omitirlo', async () => {
    const repositories = memoryRepositories();
    const withBank = await createAccount(repositories, {
      name: 'Nómina',
      type: 'personal',
      currency: 'EUR',
      initialBalanceMinor: 1000,
      bankId: 'bbva',
    });
    expect(withBank.bankId).toBe('bbva');

    const withoutBank = await createAccount(repositories, {
      name: 'Ahorros',
      type: 'personal',
      currency: 'EUR',
      initialBalanceMinor: 1000,
    });
    expect(withoutBank.bankId).toBeNull();

    await expect(
      createAccount(repositories, {
        name: 'Inventada',
        type: 'personal',
        currency: 'EUR',
        initialBalanceMinor: 1000,
        bankId: 'inexistente' as BankId,
      }),
    ).rejects.toBeInstanceOf(ValidationError);
  });

  it('cambia y limpia el banco al editar una cuenta', async () => {
    const repositories = memoryRepositories();
    const account = await createAccount(repositories, {
      name: 'Nómina',
      type: 'personal',
      currency: 'EUR',
      initialBalanceMinor: 1000,
      bankId: 'santander',
    });
    expect((await updateAccount(repositories, account.id, { bankId: 'cash' })).bankId).toBe('cash');
    expect((await updateAccount(repositories, account.id, { bankId: null })).bankId).toBeNull();
    expect(
      (await updateAccount(repositories, account.id, { name: 'Renombrada' })).bankId,
    ).toBeNull();
  });

  it('registra movimientos y crea la recurrencia cuando se repite', async () => {
    const repositories = memoryRepositories();
    const account = await createAccount(repositories, {
      name: 'Cuenta',
      type: 'personal',
      currency: 'EUR',
      initialBalanceMinor: 1000,
    });
    const movement = await recordMovement(repositories, {
      accountId: account.id,
      type: 'expense',
      amountMinor: 1299,
      date: '2026-11-07',
      concept: 'Vídeo',
      category: 'Suscripciones',
      repeat: { frequency: 'monthly' },
    });
    expect(movement.recurrenceId).toBeTruthy();
    const recurrences = await repositories.recurrences.list();
    expect(recurrences).toHaveLength(1);
    expect(recurrences[0]?.nextDate).toBe('2026-12-07');
  });

  it('guarda el autor del movimiento en cuentas conjuntas', async () => {
    const repositories = memoryRepositories();
    const joint = await createAccount(repositories, {
      name: 'Cuenta conjunta',
      type: 'joint',
      currency: 'EUR',
      initialBalanceMinor: 1000,
      members: [{ id: 'm-ana', name: 'Ana', role: 'admin' }],
    });
    const movement = await recordMovement(repositories, {
      accountId: joint.id,
      type: 'expense',
      amountMinor: 1000,
      date: '2026-11-07',
      concept: 'Compra',
      category: 'Alimentación',
      memberId: 'm-ana',
    });
    expect(movement.memberId).toBe('m-ana');

    await expect(
      recordMovement(repositories, {
        accountId: joint.id,
        type: 'expense',
        amountMinor: 1000,
        date: '2026-11-07',
        concept: 'Compra',
        category: 'Alimentación',
        memberId: 'm-otra',
      }),
    ).rejects.toBeInstanceOf(ValidationError);

    const personal = await createAccount(repositories, {
      name: 'Personal',
      type: 'personal',
      currency: 'EUR',
      initialBalanceMinor: 1000,
    });
    const plain = await recordMovement(repositories, {
      accountId: personal.id,
      type: 'income',
      amountMinor: 1000,
      date: '2026-11-07',
      concept: 'Ingreso',
      category: 'Ingresos',
    });
    expect(plain.memberId).toBeNull();
  });

  it('paga una recurrencia y avanza su próxima fecha', async () => {
    const repositories = memoryRepositories();
    const account = await createAccount(repositories, {
      name: 'Cuenta',
      type: 'personal',
      currency: 'EUR',
      initialBalanceMinor: 1000,
    });
    await repositories.recurrences.put({
      id: 'rec-1',
      accountId: account.id,
      type: 'expense',
      amountMinor: 1299,
      currency: 'EUR',
      concept: 'Vídeo',
      category: 'Suscripciones',
      frequency: 'monthly',
      nextDate: '2026-11-20',
      createdAt: '2026-10-01T00:00:00.000Z',
    });
    const movement = await payRecurrence(repositories, 'rec-1', { date: '2026-11-29' });
    expect(movement.concept).toBe('Vídeo');
    expect(movement.recurrenceId).toBe('rec-1');
    // El id conserva la ocurrencia prevista aunque el pago se registre hoy.
    expect(movement.id).toBe(paymentMovementId('recurrence', 'rec-1', '2026-11-20'));
    expect(movement.date).toBe('2026-11-29');
    const recurrence = await repositories.recurrences.get('rec-1');
    expect(recurrence?.nextDate).toBe('2026-12-20');
  });

  it('no duplica el pago de una recurrencia para la misma fecha', async () => {
    const repositories = memoryRepositories();
    const account = await createAccount(repositories, {
      name: 'Cuenta',
      type: 'personal',
      currency: 'EUR',
      initialBalanceMinor: 1000,
    });
    await repositories.recurrences.put({
      id: 'rec-idempotent',
      accountId: account.id,
      type: 'expense',
      amountMinor: 999,
      currency: 'EUR',
      concept: 'Música',
      category: 'Suscripciones',
      frequency: 'monthly',
      nextDate: '2026-11-20',
      createdAt: '2026-10-01T00:00:00.000Z',
    });

    const first = await payRecurrence(repositories, 'rec-idempotent', {
      date: '2026-11-29',
    });
    const second = await payRecurrence(repositories, 'rec-idempotent', {
      date: '2026-11-29',
    });

    expect(second.id).toBe(first.id);
    expect(await repositories.movements.listByAccount(account.id)).toHaveLength(1);
    const recurrence = await repositories.recurrences.get('rec-idempotent');
    expect(recurrence?.nextDate).toBe('2026-12-20');
  });

  it('edita una recurrencia conservando su identidad y divisa', async () => {
    const repositories = memoryRepositories();
    const account = await createAccount(repositories, {
      name: 'Cuenta',
      type: 'personal',
      currency: 'EUR',
      initialBalanceMinor: 1000,
    });
    await repositories.recurrences.put({
      id: 'rec-edit',
      accountId: account.id,
      type: 'expense',
      amountMinor: 1299,
      currency: 'EUR',
      concept: 'Vídeo',
      category: 'Suscripciones',
      frequency: 'monthly',
      nextDate: '2026-11-20',
      createdAt: '2026-10-01T00:00:00.000Z',
    });

    const updated = await updateRecurrence(repositories, 'rec-edit', {
      type: 'expense',
      amountMinor: 1599,
      concept: ' Vídeo Premium ',
      category: 'Suscripciones',
      frequency: 'yearly',
      nextDate: '2026-12-01',
      endDate: null,
    });

    expect(updated.id).toBe('rec-edit');
    expect(updated.accountId).toBe(account.id);
    expect(updated.currency).toBe('EUR');
    expect(updated.createdAt).toBe('2026-10-01T00:00:00.000Z');
    expect(updated.concept).toBe('Vídeo Premium');
    expect(updated.amountMinor).toBe(1599);
    expect(updated.frequency).toBe('yearly');
    expect(updated.nextDate).toBe('2026-12-01');
    expect(await repositories.recurrences.get('rec-edit')).toEqual(updated);

    const legacy = await updateRecurrence(
      repositories,
      'rec-edit',
      {
        type: 'expense',
        amountMinor: 1599,
        concept: 'Vídeo Premium Plus',
        category: 'Suscripciones',
        frequency: 'yearly',
        nextDate: '2026-12-01',
        endDate: null,
      },
      { today: new Date('2026-12-16T12:00:00') },
    );
    expect(legacy.rateHistory).toEqual(updated.rateHistory);
  });

  it('guarda el histórico mensual al cambiar importe o frecuencia de una recurrencia', async () => {
    const repositories = memoryRepositories();
    const account = await createAccount(repositories, {
      name: 'Cuenta',
      type: 'personal',
      currency: 'EUR',
      initialBalanceMinor: 1000,
    });
    await repositories.recurrences.put({
      id: 'rec-history',
      accountId: account.id,
      type: 'income',
      amountMinor: 200000,
      currency: 'EUR',
      concept: 'Nómina',
      category: 'Ingresos',
      frequency: 'monthly',
      nextDate: '2026-11-01',
      createdAt: '2026-10-01T00:00:00.000Z',
    });

    const edited = await updateRecurrence(
      repositories,
      'rec-history',
      {
        type: 'income',
        amountMinor: 220000,
        concept: 'Nómina',
        category: 'Ingresos',
        frequency: 'monthly',
        nextDate: '2026-11-01',
        endDate: null,
      },
      { today: new Date('2026-12-16T12:00:00') },
    );
    expect(edited.rateHistory).toEqual([
      { effectiveMonth: '2026-10', amountMinor: 200000, frequency: 'monthly' },
      { effectiveMonth: '2026-12', amountMinor: 220000, frequency: 'monthly' },
    ]);

    const sameMonth = await updateRecurrence(
      repositories,
      'rec-history',
      {
        type: 'income',
        amountMinor: 230000,
        concept: 'Nómina',
        category: 'Ingresos',
        frequency: 'monthly',
        nextDate: '2026-11-01',
        endDate: null,
      },
      { today: new Date('2026-12-20T12:00:00') },
    );
    expect(sameMonth.rateHistory).toEqual([
      { effectiveMonth: '2026-10', amountMinor: 200000, frequency: 'monthly' },
      { effectiveMonth: '2026-12', amountMinor: 230000, frequency: 'monthly' },
    ]);
  });

  it('rechaza una edición de recurrencia con fecha de fin anterior', async () => {
    const repositories = memoryRepositories();
    const account = await createAccount(repositories, {
      name: 'Cuenta',
      type: 'personal',
      currency: 'EUR',
      initialBalanceMinor: 1000,
    });
    await repositories.recurrences.put({
      id: 'rec-invalid',
      accountId: account.id,
      type: 'expense',
      amountMinor: 1000,
      currency: 'EUR',
      concept: 'Temporal',
      category: 'Ocio',
      frequency: 'monthly',
      nextDate: '2026-11-29',
      createdAt: '2026-10-01T00:00:00.000Z',
    });

    await expect(
      updateRecurrence(repositories, 'rec-invalid', {
        type: 'expense',
        amountMinor: 1000,
        concept: 'Temporal',
        category: 'Ocio',
        frequency: 'monthly',
        nextDate: '2026-11-29',
        endDate: '2026-11-01',
      }),
    ).rejects.toThrow(ValidationError);
    expect((await repositories.recurrences.get('rec-invalid'))?.nextDate).toBe('2026-11-29');
  });

  it('pausa y reanuda una recurrencia con la próxima fecha pasada', async () => {
    const repositories = memoryRepositories();
    const account = await createAccount(repositories, {
      name: 'Cuenta',
      type: 'personal',
      currency: 'EUR',
      initialBalanceMinor: 1000,
    });
    await repositories.recurrences.put({
      id: 'rec-pause',
      accountId: account.id,
      type: 'expense',
      amountMinor: 1299,
      currency: 'EUR',
      concept: 'Vídeo',
      category: 'Suscripciones',
      frequency: 'monthly',
      nextDate: '2026-09-20',
      createdAt: '2026-08-01T00:00:00.000Z',
    });

    const paused = await setRecurrencePaused(
      repositories,
      'rec-pause',
      true,
      new Date('2026-11-15T12:00:00.000Z'),
    );
    expect(paused.paused).toBe(true);
    expect(paused.nextDate).toBe('2026-09-20');

    const resumed = await setRecurrencePaused(
      repositories,
      'rec-pause',
      false,
      new Date('2026-11-15T12:00:00.000Z'),
    );
    expect(resumed.paused).toBe(false);
    expect(resumed.nextDate).toBe('2026-11-20');
    expect(await repositories.movements.list()).toHaveLength(0);
  });

  it('reanuda una recurrencia futura sin mover la fecha', async () => {
    const repositories = memoryRepositories();
    const account = await createAccount(repositories, {
      name: 'Cuenta',
      type: 'personal',
      currency: 'EUR',
      initialBalanceMinor: 1000,
    });
    await repositories.recurrences.put({
      id: 'rec-future',
      accountId: account.id,
      type: 'expense',
      amountMinor: 1299,
      currency: 'EUR',
      concept: 'Vídeo',
      category: 'Suscripciones',
      frequency: 'monthly',
      nextDate: '2026-12-20',
      paused: true,
      createdAt: '2026-08-01T00:00:00.000Z',
    });

    const resumed = await setRecurrencePaused(
      repositories,
      'rec-future',
      false,
      new Date('2026-11-15T12:00:00.000Z'),
    );
    expect(resumed.paused).toBe(false);
    expect(resumed.nextDate).toBe('2026-12-20');
  });

  it('elimina una recurrencia y conserva sus movimientos', async () => {
    const repositories = memoryRepositories();
    const account = await createAccount(repositories, {
      name: 'Cuenta',
      type: 'personal',
      currency: 'EUR',
      initialBalanceMinor: 1000,
    });
    await repositories.recurrences.put({
      id: 'rec-delete',
      accountId: account.id,
      type: 'expense',
      amountMinor: 1299,
      currency: 'EUR',
      concept: 'Vídeo',
      category: 'Suscripciones',
      frequency: 'monthly',
      nextDate: '2026-12-20',
      createdAt: '2026-08-01T00:00:00.000Z',
    });
    await payRecurrence(repositories, 'rec-delete', { date: '2026-11-20' });
    expect(await repositories.movements.list()).toHaveLength(1);

    await deleteRecurrence(repositories, 'rec-delete');

    expect(await repositories.recurrences.get('rec-delete')).toBeUndefined();
    const movements = await repositories.movements.list();
    expect(movements).toHaveLength(1);
    expect(movements[0]?.recurrenceId).toBe('rec-delete');
  });

  it('elimina la recurrencia cuando el pago supera su fecha de fin', async () => {
    const repositories = memoryRepositories();
    const account = await createAccount(repositories, {
      name: 'Cuenta',
      type: 'personal',
      currency: 'EUR',
      initialBalanceMinor: 1000,
    });
    await repositories.recurrences.put({
      id: 'rec-end',
      accountId: account.id,
      type: 'expense',
      amountMinor: 1000,
      currency: 'EUR',
      concept: 'Temporal',
      category: 'Ocio',
      frequency: 'monthly',
      nextDate: '2026-11-29',
      endDate: '2026-11-30',
      createdAt: '2026-10-01T00:00:00.000Z',
    });
    await payRecurrence(repositories, 'rec-end', { date: '2026-11-29' });
    expect(await repositories.recurrences.get('rec-end')).toBeUndefined();
  });

  it('expone la evolución del saldo del mes en el resumen con la divisa de referencia', async () => {
    const repositories = memoryRepositories();
    const eur = await createAccount(repositories, {
      name: 'Cuenta',
      type: 'personal',
      currency: 'EUR',
      initialBalanceMinor: 100000,
    });
    const usd = await createAccount(repositories, {
      name: 'Cuenta USD',
      type: 'personal',
      currency: 'USD',
      initialBalanceMinor: 100000,
    });
    await repositories.movements.put({
      id: 'eur-week',
      accountId: eur.id,
      type: 'expense',
      amountMinor: 1250,
      currency: 'EUR',
      date: '2026-11-24',
      concept: 'Café',
      category: 'Ocio',
      createdAt: '2026-11-24T08:00:00.000Z',
    });
    await repositories.movements.put({
      id: 'eur-income',
      accountId: eur.id,
      type: 'income',
      amountMinor: 5000,
      currency: 'EUR',
      date: '2026-11-24',
      concept: 'Nómina',
      category: 'Ingresos',
      createdAt: '2026-11-24T09:00:00.000Z',
    });
    await repositories.movements.put({
      id: 'usd-week',
      accountId: usd.id,
      type: 'expense',
      amountMinor: 9999,
      currency: 'USD',
      date: '2026-11-24',
      concept: 'Café USD',
      category: 'Ocio',
      createdAt: '2026-11-24T08:00:00.000Z',
    });

    const overview = await getOverview(repositories, new Date('2026-11-24T12:00:00.000Z'));
    expect(overview.month.currency).toBe('EUR');
    expect(overview.month.expenseMinor).toBe(1250);
    expect(overview.month.incomeMinor).toBe(5000);
    expect(overview.month.netMinor).toBe(3750);
    expect(overview.month.count).toBe(2);
    expect(overview.month.daysInMonth).toBe(30);
    expect(overview.month.elapsedDays).toBe(24);
    expect(overview.month.openingDate).toBe('2026-10-31');
    expect(overview.month.openingBalanceMinor).toBe(100000);
    expect(overview.month.days[23]).toMatchObject({
      expenseMinor: 1250,
      incomeMinor: 5000,
      balanceMinor: 103750,
    });
    expect(overview.month.days[23]?.movements[0]?.concept).toBe('Café');
    expect(overview.month.estimate.estimateMinor).toBeNull();
  });

  it('expone los planes activos del resumen con vencidos primero', async () => {
    const repositories = memoryRepositories();
    const account = await createAccount(repositories, {
      name: 'Cuenta',
      type: 'personal',
      currency: 'EUR',
      initialBalanceMinor: 100000,
    });
    const basePlan = {
      accountId: account.id,
      currency: 'EUR',
      frequency: 'monthly' as const,
      createdAt: '2026-08-01T09:00:00.000Z',
    };
    await repositories.installments.put({
      ...basePlan,
      id: 'future-plan',
      concept: 'Futuro',
      totalMinor: 40000,
      installments: 4,
      paidInstallments: 1,
      firstDueDate: '2026-11-01',
    });
    await repositories.installments.put({
      ...basePlan,
      id: 'overdue-plan',
      concept: 'Vencido',
      totalMinor: 60000,
      installments: 6,
      paidInstallments: 2,
      firstDueDate: '2026-09-10',
    });
    await repositories.installments.put({
      ...basePlan,
      id: 'completed-plan',
      concept: 'Completado',
      totalMinor: 30000,
      installments: 3,
      paidInstallments: 3,
      firstDueDate: '2026-08-01',
    });

    const overview = await getOverview(repositories, new Date('2026-11-24T12:00:00.000Z'));
    expect(overview.installments.map((plan) => plan.id)).toEqual(['overdue-plan', 'future-plan']);
    expect(nextInstallment(overview.installments[0]!)).toMatchObject({
      dueDate: '2026-11-10',
      number: 3,
    });
    expect(installmentProgress(overview.installments[1]!)).toMatchObject({
      paid: 1,
      total: 4,
      percent: 25,
    });
  });

  it('expone las recurrentes de gasto activas ordenadas por próxima fecha', async () => {
    const repositories = memoryRepositories();
    const account = await createAccount(repositories, {
      name: 'Cuenta',
      type: 'personal',
      currency: 'EUR',
      initialBalanceMinor: 100000,
    });
    const base = {
      accountId: account.id,
      currency: 'EUR',
      category: 'Ocio',
      frequency: 'monthly' as const,
      createdAt: '2026-08-01T09:00:00.000Z',
    };
    await repositories.recurrences.put({
      ...base,
      id: 'future-rec',
      type: 'expense',
      concept: 'Futura',
      amountMinor: 1000,
      nextDate: '2026-12-05',
    });
    await repositories.recurrences.put({
      ...base,
      id: 'past-rec',
      type: 'expense',
      concept: 'Atrasada',
      amountMinor: 2000,
      nextDate: '2026-11-10',
    });
    await repositories.recurrences.put({
      ...base,
      id: 'paused-rec',
      type: 'expense',
      concept: 'Pausada',
      amountMinor: 3000,
      nextDate: '2026-11-01',
      paused: true,
    });
    await repositories.recurrences.put({
      ...base,
      id: 'income-rec',
      type: 'income',
      concept: 'Nómina',
      amountMinor: 4000,
      nextDate: '2026-11-20',
    });

    const overview = await getOverview(repositories, new Date('2026-11-24T12:00:00.000Z'));
    expect(overview.recurrences.map((recurrence) => recurrence.id)).toEqual([
      'past-rec',
      'future-rec',
    ]);
  });

  it('lleva una nómina de fin de mes a la previsión sin adelantarla al saldo real', async () => {
    const repositories = memoryRepositories();
    const eur = await createAccount(repositories, {
      name: 'Cuenta',
      type: 'personal',
      currency: 'EUR',
      initialBalanceMinor: 100000,
    });
    await repositories.movements.put({
      id: 'rent',
      accountId: eur.id,
      type: 'expense',
      amountMinor: 85000,
      currency: 'EUR',
      date: '2026-11-02',
      concept: 'Alquiler',
      category: 'Vivienda',
      createdAt: '2026-11-02T08:00:00.000Z',
    });
    await repositories.movements.put({
      id: 'salary',
      accountId: eur.id,
      type: 'income',
      amountMinor: 240000,
      currency: 'EUR',
      date: '2026-11-30',
      concept: 'Nómina',
      category: 'Ingresos',
      createdAt: '2026-11-01T08:00:00.000Z',
    });

    const overview = await getOverview(repositories, new Date('2026-11-29T12:00:00.000Z'));
    expect(overview.totalBalances).toEqual([{ minor: 15000, currency: 'EUR' }]);
    expect(overview.balancesByAccount[eur.id]?.minor).toBe(15000);
    expect(overview.month.incomeMinor).toBe(0);
    expect(overview.month.netMinor).toBe(-85000);
    expect(overview.month.days[28]?.balanceMinor).toBe(15000);
    expect(overview.projections).toEqual([{ minor: 255000, currency: 'EUR' }]);
  });

  it('calcula la liquidación y conserva el historial al saldar', async () => {
    const repositories = memoryRepositories();
    const group = await createGroup(repositories, {
      name: 'Piso',
      currency: 'EUR',
      members: [{ name: 'Ana' }, { name: 'Luis' }, { name: 'Marta' }],
    });
    const [ana, luis, marta] = group.members;
    await addGroupExpense(repositories, {
      groupId: group.id,
      payerMemberId: ana!.id,
      amountMinor: 9000,
      splitMode: 'equal',
      shares: [ana!, luis!, marta!].map((member) => ({
        memberId: member.id,
        amountMinor: 3000,
      })),
      date: '2026-11-10',
      concept: 'Cena',
    });
    const before = await getGroupSummary(repositories, group.id);
    expect(before?.pendingTotalMinor).toBe(6000);
    expect(before?.settlement).toHaveLength(2);
    await settleTransfer(repositories, {
      groupId: group.id,
      fromMemberId: luis!.id,
      toMemberId: ana!.id,
      amountMinor: 3000,
    });
    const after = await getGroupSummary(repositories, group.id);
    expect(after?.pendingTotalMinor).toBe(3000);
    expect(after?.transfers).toHaveLength(1);
  });

  it('marca al creador como la persona del perfil', async () => {
    const repositories = memoryRepositories();
    const group = await createGroup(repositories, {
      name: 'Piso',
      currency: 'EUR',
      members: [{ name: 'Adrián', isSelf: true }, { name: 'Ana' }],
    });
    expect(group.members.find((member) => member.isSelf)?.name).toBe('Adrián');

    const fallback = await createGroup(repositories, {
      name: 'Viaje',
      currency: 'EUR',
      members: [{ name: 'Ana' }, { name: 'Luis' }],
    });
    expect(fallback.members[0]?.isSelf).toBe(true);

    await expect(
      createGroup(repositories, {
        name: 'Duplicado',
        currency: 'EUR',
        members: [{ name: 'Ana', isSelf: true }, { name: 'Luis', isSelf: true }],
      }),
    ).rejects.toThrow(/perfil/);
  });

  it('añade miembros y rechaza duplicados', async () => {
    const repositories = memoryRepositories();
    const group = await createGroup(repositories, {
      name: 'Piso',
      currency: 'EUR',
      members: [{ name: 'Ana' }, { name: 'Luis' }],
    });
    const updated = await addGroupMember(repositories, group.id, { name: '  Marta ' });
    expect(updated.members.find((member) => member.name === 'Marta')?.role).toBe('editor');
    await expect(
      addGroupMember(repositories, group.id, { name: 'marta' }),
    ).rejects.toThrow(/ya está en el grupo/);
    await expect(
      addGroupMember(repositories, group.id, { name: '   ' }),
    ).rejects.toThrow(/obligatorio/);
  });

  it('actualiza un gasto grupal y recalcula la liquidación', async () => {
    const repositories = memoryRepositories();
    const group = await createGroup(repositories, {
      name: 'Piso',
      currency: 'EUR',
      members: [{ name: 'Ana' }, { name: 'Luis' }],
    });
    const [ana, luis] = group.members;
    const expense = await addGroupExpense(repositories, {
      groupId: group.id,
      payerMemberId: ana!.id,
      amountMinor: 1000,
      splitMode: 'equal',
      shares: [
        { memberId: ana!.id, amountMinor: 500 },
        { memberId: luis!.id, amountMinor: 500 },
      ],
      date: '2026-11-10',
      concept: 'Cena',
    });

    const updated = await updateGroupExpense(repositories, expense.id, {
      groupId: group.id,
      payerMemberId: ana!.id,
      amountMinor: 1200,
      splitMode: 'equal',
      shares: [
        { memberId: ana!.id, amountMinor: 600 },
        { memberId: luis!.id, amountMinor: 600 },
      ],
      date: '2026-11-11',
      concept: ' Cena editada ',
    });

    expect(updated.id).toBe(expense.id);
    expect(updated.concept).toBe('Cena editada');
    expect(updated.amountMinor).toBe(1200);
    const summary = await getGroupSummary(repositories, group.id);
    expect(summary?.expenses[0]?.concept).toBe('Cena editada');
    expect(summary?.pendingTotalMinor).toBe(600);

    await expect(
      updateGroupExpense(repositories, 'missing', {
        groupId: group.id,
        payerMemberId: ana!.id,
        amountMinor: 1200,
        splitMode: 'equal',
        shares: [],
        date: '2026-11-11',
        concept: 'Cena',
      }),
    ).rejects.toThrow(NotFoundError);

    await expect(
      updateGroupExpense(repositories, expense.id, {
        groupId: group.id,
        payerMemberId: ana!.id,
        amountMinor: 1200,
        splitMode: 'equal',
        shares: [
          { memberId: ana!.id, amountMinor: 500 },
          { memberId: luis!.id, amountMinor: 500 },
        ],
        date: '2026-11-11',
        concept: 'Cena',
      }),
    ).rejects.toThrow(ValidationError);
  });

  it('guarda y actualiza el ingreso mensual de los miembros', async () => {
    const repositories = memoryRepositories();
    const group = await createGroup(repositories, {
      name: 'Piso',
      currency: 'EUR',
      members: [
        { name: 'Ana', monthlyIncomeMinor: 220000 },
        { name: 'Luis', monthlyIncomeMinor: 0 },
      ],
    });
    const [ana, luis] = group.members;
    expect(ana?.monthlyIncomeMinor).toBe(220000);
    expect(luis?.monthlyIncomeMinor).toBeUndefined();

    const updated = await updateGroupMemberIncome(repositories, group.id, ana!.id, 180000);
    expect(updated.members.find((member) => member.id === ana!.id)?.monthlyIncomeMinor).toBe(
      180000,
    );

    const cleared = await updateGroupMemberIncome(repositories, group.id, ana!.id, null);
    expect(
      cleared.members.find((member) => member.id === ana!.id)?.monthlyIncomeMinor,
    ).toBeUndefined();

    await expect(updateGroupMemberIncome(repositories, group.id, ana!.id, -1)).rejects.toThrow(
      ValidationError,
    );
  });

  it('construye un reparto según ingresos', async () => {
    const repositories = memoryRepositories();
    const group = await createGroup(repositories, {
      name: 'Piso',
      currency: 'EUR',
      members: [
        { name: 'Ana', monthlyIncomeMinor: 220000 },
        { name: 'Luis', monthlyIncomeMinor: 140000 },
      ],
    });
    const [ana, luis] = group.members;
    const built = buildGroupExpenseFromForm({
      group,
      payerMemberId: ana!.id,
      amountMinor: 5400,
      currency: 'EUR',
      splitMode: 'income',
      memberIds: [ana!.id, luis!.id],
      incomes: { [ana!.id]: ana!.monthlyIncomeMinor!, [luis!.id]: luis!.monthlyIncomeMinor! },
      date: '2026-11-10',
      concept: 'Cena',
    });
    expect(built.shares).toEqual([
      { memberId: ana!.id, amountMinor: 3300 },
      { memberId: luis!.id, amountMinor: 2100 },
    ]);
  });

  it('calcula el ingreso automático desde la cuenta vinculada', async () => {
    const repositories = memoryRepositories();
    const account = await createAccount(repositories, {
      name: 'Cuenta diaria',
      type: 'personal',
      currency: 'EUR',
      initialBalanceMinor: 1000,
    });
    await repositories.recurrences.put({
      id: 'rec-1',
      accountId: account.id,
      type: 'income',
      amountMinor: 240000,
      currency: 'EUR',
      concept: 'Nómina',
      category: 'Ingresos',
      frequency: 'monthly',
      nextDate: '2026-12-01',
      createdAt: '2026-01-01T00:00:00.000Z',
    });
    const group = await createGroup(repositories, {
      name: 'Piso',
      currency: 'EUR',
      members: [
        { name: 'Marta', accountId: account.id },
        { name: 'Ana', monthlyIncomeMinor: 220000 },
      ],
    });
    const [marta, ana] = group.members;
    const summary = await getGroupSummary(repositories, group.id);
    expect(summary?.memberIncomes[marta!.id]).toBe(240000);
    expect(summary?.memberIncomes[ana!.id]).toBe(220000);
    expect(summary?.memberAccountNames[marta!.id]).toBe('Cuenta diaria');

    const manual = await updateGroupMemberIncome(repositories, group.id, marta!.id, 1000);
    expect(manual.members.find((member) => member.id === marta!.id)).toMatchObject({
      incomeMode: 'manual',
      monthlyIncomeMinor: 1000,
    });
    expect((await getGroupSummary(repositories, group.id))?.memberIncomes[marta!.id]).toBe(1000);

    await expect(
      updateGroupMemberAccount(repositories, group.id, ana!.id, account.id),
    ).rejects.toThrow(/vinculada/);

    const unlinked = await updateGroupMemberAccount(repositories, group.id, marta!.id, null);
    const unlinkedMember = unlinked.members.find((member) => member.id === marta!.id);
    expect(unlinkedMember?.accountId).toBeUndefined();
    expect(unlinkedMember?.monthlyIncomeMinor).toBeUndefined();
    expect(unlinkedMember?.incomeMode).toBeUndefined();
  });

  it('configura la selección de recurrencias de ingreso de un miembro', async () => {
    const repositories = memoryRepositories();
    const account = await createAccount(repositories, {
      name: 'Cuenta diaria',
      type: 'personal',
      currency: 'EUR',
      initialBalanceMinor: 1000,
    });
    const otherAccount = await createAccount(repositories, {
      name: 'Otra',
      type: 'personal',
      currency: 'EUR',
      initialBalanceMinor: 1000,
    });
    const base = {
      accountId: account.id,
      type: 'income' as const,
      amountMinor: 200000,
      currency: 'EUR',
      concept: 'Nómina',
      category: 'Ingresos',
      frequency: 'monthly' as const,
      nextDate: '2026-11-01',
      createdAt: '2026-01-01T00:00:00.000Z',
    };
    await repositories.recurrences.put({ ...base, id: 'rec-1' });
    await repositories.recurrences.put({ ...base, id: 'rec-2', amountMinor: 50000, concept: 'Extras' });
    await repositories.recurrences.put({
      ...base,
      id: 'rec-gasto',
      accountId: account.id,
      type: 'expense',
    });
    await repositories.recurrences.put({ ...base, id: 'rec-otra', accountId: otherAccount.id });
    const group = await createGroup(repositories, {
      name: 'Piso',
      currency: 'EUR',
      members: [
        { name: 'Marta', accountId: account.id, incomeMode: 'recurrences', incomeRecurrenceIds: ['rec-1'] },
        { name: 'Ana', monthlyIncomeMinor: 100000 },
      ],
    });
    const [marta, ana] = group.members;
    expect((await getGroupSummary(repositories, group.id))?.memberIncomes[marta!.id]).toBe(200000);

    const selected = await updateGroupMemberRecurrenceSelection(repositories, group.id, marta!.id, [
      'rec-2',
      'rec-1',
      'rec-1',
    ]);
    const selectedMember = selected.members.find((member) => member.id === marta!.id);
    expect(selectedMember?.incomeMode).toBe('recurrences');
    expect(selectedMember?.incomeRecurrenceIds).toEqual(['rec-1', 'rec-2']);
    expect((await getGroupSummary(repositories, group.id))?.memberIncomes[marta!.id]).toBe(250000);

    const manual = await updateGroupMemberIncome(repositories, group.id, marta!.id, 180000);
    expect(manual.members.find((member) => member.id === marta!.id)).toMatchObject({
      incomeMode: 'manual',
      incomeRecurrenceIds: ['rec-1', 'rec-2'],
      monthlyIncomeMinor: 180000,
    });
    expect((await getGroupSummary(repositories, group.id))?.memberIncomes[marta!.id]).toBe(180000);

    await expect(
      updateGroupMemberRecurrenceSelection(repositories, group.id, marta!.id, ['rec-otra']),
    ).rejects.toThrow(/cuenta vinculada/);
    await expect(
      updateGroupMemberRecurrenceSelection(repositories, group.id, marta!.id, ['rec-gasto']),
    ).rejects.toThrow(/cuenta vinculada/);
    await expect(
      updateGroupMemberRecurrenceSelection(repositories, group.id, marta!.id, ['rec-missing']),
    ).rejects.toThrow(/no existe/);
    await expect(
      updateGroupMemberRecurrenceSelection(repositories, group.id, ana!.id, ['rec-1']),
    ).rejects.toThrow(/cuenta vinculada/);

    const cleared = await updateGroupMemberRecurrenceSelection(repositories, group.id, marta!.id, []);
    expect(cleared.members.find((member) => member.id === marta!.id)?.incomeRecurrenceIds).toEqual(
      [],
    );
    expect((await getGroupSummary(repositories, group.id))?.memberIncomes[marta!.id]).toBe(0);
  });

  it('resuelve el ingreso del resumen según el cambio de importe por mes', async () => {
    const repositories = memoryRepositories();
    const account = await createAccount(repositories, {
      name: 'Cuenta diaria',
      type: 'personal',
      currency: 'EUR',
      initialBalanceMinor: 1000,
    });
    await repositories.recurrences.put({
      id: 'rec-rate',
      accountId: account.id,
      type: 'income',
      amountMinor: 220000,
      currency: 'EUR',
      concept: 'Nómina',
      category: 'Ingresos',
      frequency: 'monthly',
      nextDate: '2026-11-01',
      rateHistory: [
        { effectiveMonth: '2026-10', amountMinor: 200000, frequency: 'monthly' },
        { effectiveMonth: '2026-11', amountMinor: 220000, frequency: 'monthly' },
      ],
      createdAt: '2026-10-01T00:00:00.000Z',
    });
    const group = await createGroup(repositories, {
      name: 'Piso',
      currency: 'EUR',
      members: [{ name: 'Marta', accountId: account.id }, { name: 'Ana' }],
    });
    const [marta] = group.members;
    expect((await getGroupSummary(repositories, group.id))?.memberIncomes[marta!.id]).toBe(220000);
  });

  it('solo permite cambiar roles a administración', async () => {
    const repositories = memoryRepositories();
    const group = await createGroup(repositories, {
      name: 'Piso',
      currency: 'EUR',
      members: [{ name: 'Ana' }, { name: 'Luis' }],
    });
    const [ana, luis] = group.members;
    await expect(
      updateGroupRole(repositories, group.id, luis!.id, 'admin', luis!.id),
    ).rejects.toThrow(/administradora/);
    const updated = await updateGroupRole(repositories, group.id, luis!.id, 'admin', ana!.id);
    expect(updated.members.find((member) => member.id === luis!.id)?.role).toBe('admin');
  });
});

describe('nombre del perfil', () => {
  it('guarda el nombre recortado y lo conserva al leer los ajustes', async () => {
    const repositories = memoryRepositories();
    const updated = await updateProfileName(repositories, '  Ana Ruiz  ');
    expect(updated.displayName).toBe('Ana Ruiz');
    expect((await repositories.settings.get()).displayName).toBe('Ana Ruiz');
  });

  it('rechaza un nombre vacío sin alterar el guardado', async () => {
    const repositories = memoryRepositories();
    await updateProfileName(repositories, 'Ana');
    await expect(updateProfileName(repositories, '   ')).rejects.toThrow(ValidationError);
    expect((await repositories.settings.get()).displayName).toBe('Ana');
  });

  it('rechaza un nombre demasiado largo', async () => {
    const repositories = memoryRepositories();
    await expect(updateProfileName(repositories, 'A'.repeat(41))).rejects.toThrow(/40 caracteres/);
    expect((await repositories.settings.get()).displayName).toBeUndefined();
  });

  it('guarda la divisa principal y el día de ingreso', async () => {
    const repositories = memoryRepositories();
    const updated = await updateProfilePreferences(repositories, {
      primaryCurrency: 'usd',
      primaryIncomeDay: 25,
    });
    expect(updated.primaryCurrency).toBe('USD');
    expect(updated.primaryIncomeDay).toBe(25);

    const cleared = await updateProfilePreferences(repositories, { primaryIncomeDay: null });
    expect(cleared.primaryIncomeDay).toBeNull();
  });

  it('rechaza una divisa o un día de ingreso inválidos', async () => {
    const repositories = memoryRepositories();
    await expect(
      updateProfilePreferences(repositories, { primaryCurrency: 'euros' }),
    ).rejects.toThrow(ValidationError);
    await expect(updateProfilePreferences(repositories, { primaryIncomeDay: 32 })).rejects.toThrow(
      /entre 1 y 31/,
    );
    const settings = await repositories.settings.get();
    expect(settings.primaryCurrency).toBeUndefined();
    expect(settings.primaryIncomeDay).toBeUndefined();
  });
});

describe('altas de plazos y recurrencias', () => {
  async function account(repositories: Repositories, currency = 'EUR') {
    return createAccount(repositories, {
      name: 'Cuenta',
      type: 'personal',
      currency,
      initialBalanceMinor: 100000,
    });
  }

  it('crea un plan de plazos con la divisa de la cuenta y sin movimientos', async () => {
    const repositories = memoryRepositories();
    const created = await account(repositories, 'USD');

    const plan = await createInstallmentPlan(repositories, {
      accountId: created.id,
      concept: ' Portátil ',
      totalMinor: 30000,
      installments: 3,
      firstDueDate: '2026-12-01',
      frequency: 'monthly',
    });

    expect(plan.concept).toBe('Portátil');
    expect(plan.currency).toBe('USD');
    expect(plan.paidInstallments).toBe(0);
    expect(plan.installments).toBe(3);
    expect(plan.category).toBe('Otros');
    expect(await repositories.installments.list()).toHaveLength(1);
    expect(await repositories.movements.list()).toHaveLength(0);
    expect(nextInstallment(plan)?.dueDate).toBe('2026-12-01');
  });

  it('rechaza planes de plazos inválidos', async () => {
    const repositories = memoryRepositories();
    const created = await account(repositories);
    const base = {
      accountId: created.id,
      concept: 'Portátil',
      totalMinor: 30000,
      installments: 3,
      firstDueDate: '2026-12-01',
      frequency: 'monthly' as const,
    };

    await expect(createInstallmentPlan(repositories, { ...base, concept: ' ' })).rejects.toThrow(
      /concepto/,
    );
    await expect(createInstallmentPlan(repositories, { ...base, totalMinor: 0 })).rejects.toThrow(
      /importe total/,
    );
    await expect(createInstallmentPlan(repositories, { ...base, installments: 1 })).rejects.toThrow(
      /dos cuotas/,
    );
    await expect(
      createInstallmentPlan(repositories, { ...base, firstDueDate: '2026-13-01' }),
    ).rejects.toThrow(/fecha/);
    await expect(
      createInstallmentPlan(repositories, { ...base, accountId: 'acc_missing' }),
    ).rejects.toThrow(/cuenta/);
    expect(await repositories.installments.list()).toHaveLength(0);
  });

  it('crea planes derivando cuotas y total desde datos parciales', async () => {
    const repositories = memoryRepositories();
    const created = await account(repositories);

    const fromEndDate = await createInstallmentPlan(repositories, {
      accountId: created.id,
      concept: 'Hipoteca',
      totalMinor: 19200000,
      firstDueDate: '2026-12-01',
      endDate: '2027-02-01',
      frequency: 'monthly',
    });
    expect(fromEndDate.installments).toBe(3);
    expect(fromEndDate.totalMinor).toBe(19200000);
    expect(fromEndDate.paidInstallments).toBe(0);

    const fromAmount = await createInstallmentPlan(repositories, {
      accountId: created.id,
      concept: 'Préstamo',
      installmentAmountMinor: 50000,
      firstDueDate: '2026-12-01',
      endDate: '2027-01-01',
      frequency: 'monthly',
    });
    expect(fromAmount.installments).toBe(2);
    expect(fromAmount.totalMinor).toBe(100000);

    const offCadence = await createInstallmentPlan(repositories, {
      accountId: created.id,
      concept: 'Compra financiada',
      totalMinor: 120000,
      firstDueDate: '2026-11-29',
      endDate: '2027-02-10',
      frequency: 'monthly',
    });
    expect(offCadence.installments).toBe(4);
    expect(offCadence.lastDueDate).toBe('2027-02-10');
    expect(nextInstallment({ ...offCadence, paidInstallments: 3 })?.dueDate).toBe('2027-02-10');
    expect(await repositories.installments.list()).toHaveLength(3);
  });

  it('crea un plan en curso con cuotas ya pagadas', async () => {
    const repositories = memoryRepositories();
    const created = await account(repositories);

    const plan = await createInstallmentPlan(repositories, {
      accountId: created.id,
      concept: 'Hipoteca',
      installmentAmountMinor: 80000,
      installments: 240,
      paidInstallments: 60,
      firstDueDate: '2021-12-01',
      frequency: 'monthly',
    });

    expect(plan.paidInstallments).toBe(60);
    expect(installmentProgress(plan)).toMatchObject({ paid: 60, total: 240 });
    expect(nextInstallment(plan)).toMatchObject({ number: 61, dueDate: '2026-12-01' });
  });

  it('rechaza cuotas ya pagadas fuera de rango', async () => {
    const repositories = memoryRepositories();
    const created = await account(repositories);

    await expect(
      createInstallmentPlan(repositories, {
        accountId: created.id,
        concept: 'Hipoteca',
        totalMinor: 30000,
        installments: 3,
        paidInstallments: 3,
        firstDueDate: '2026-12-01',
        frequency: 'monthly',
      }),
    ).rejects.toThrow(/cuotas ya pagadas/);
    expect(await repositories.installments.list()).toHaveLength(0);
  });

  it('elimina un plan de cuotas y conserva los movimientos', async () => {
    const repositories = memoryRepositories();
    const created = await account(repositories);
    const plan = await createInstallmentPlan(repositories, {
      accountId: created.id,
      concept: 'Portátil',
      totalMinor: 30000,
      installments: 3,
      firstDueDate: '2026-12-01',
      frequency: 'monthly',
    });
    const movement = await registerInstallment(repositories, plan.id);
    expect(await repositories.movements.list()).toHaveLength(1);

    await deleteInstallmentPlan(repositories, plan.id);

    expect(await repositories.installments.get(plan.id)).toBeUndefined();
    const movements = await repositories.movements.list();
    expect(movements).toHaveLength(1);
    expect(movements[0]?.id).toBe(movement.id);
    expect(movements[0]?.installmentPlanId).toBe(plan.id);
  });

  it('cambia la primera cuota de un plan y conserva su progreso', async () => {
    const repositories = memoryRepositories();
    const created = await account(repositories);
    const plan = await createInstallmentPlan(repositories, {
      accountId: created.id,
      concept: 'Hipoteca',
      totalMinor: 60000,
      installments: 3,
      paidInstallments: 1,
      firstDueDate: '2026-12-01',
      frequency: 'monthly',
    });

    const updated = await updateInstallmentPlanFirstDueDate(repositories, plan.id, '2026-12-15');

    expect(updated.firstDueDate).toBe('2026-12-15');
    expect(updated.paidInstallments).toBe(1);
    expect(nextInstallment(updated)?.dueDate).toBe('2027-01-15');
    expect(await repositories.installments.get(plan.id)).toEqual(updated);
  });

  it('edita los datos de un plan sin perder su progreso', async () => {
    const repositories = memoryRepositories();
    const created = await account(repositories);
    const plan = await createInstallmentPlan(repositories, {
      accountId: created.id,
      concept: 'Portátil',
      totalMinor: 60000,
      installments: 3,
      paidInstallments: 1,
      firstDueDate: '2026-12-01',
      frequency: 'monthly',
    });

    const updated = await updateInstallmentPlan(repositories, plan.id, {
      accountId: created.id,
      concept: 'Portátil Pro',
      totalMinor: 90000,
      installments: 4,
      firstDueDate: '2026-12-15',
      frequency: 'monthly',
    });

    expect(updated.concept).toBe('Portátil Pro');
    expect(updated.totalMinor).toBe(90000);
    expect(updated.installments).toBe(4);
    expect(updated.paidInstallments).toBe(1);
    expect(updated.firstDueDate).toBe('2026-12-15');
    expect(await repositories.installments.get(plan.id)).toEqual(updated);
  });

  it('crea y edita un plan con entrada y pago final', async () => {
    const repositories = memoryRepositories();
    const created = await account(repositories);
    const plan = await createInstallmentPlan(repositories, {
      accountId: created.id,
      concept: 'Cocina',
      totalMinor: 120000,
      installments: 6,
      downPaymentMinor: 30000,
      finalPaymentMinor: 40000,
      principalMinor: 100000,
      firstDueDate: '2026-12-01',
      frequency: 'monthly',
    });

    expect(plan.downPaymentMinor).toBe(30000);
    expect(plan.finalPaymentMinor).toBe(40000);
    expect(plan.principalMinor).toBe(100000);
    expect(installmentAmounts(plan)).toEqual([30000, 12500, 12500, 12500, 12500, 40000]);

    const movement = await registerInstallment(repositories, plan.id);
    expect(movement.amountMinor).toBe(30000);
    expect(nextInstallment({ ...plan, paidInstallments: 1 })?.amountMinor).toBe(12500);

    const updated = await updateInstallmentPlan(repositories, plan.id, {
      accountId: created.id,
      concept: 'Cocina',
      totalMinor: 120000,
      installments: 6,
      downPaymentMinor: 20000,
      finalPaymentMinor: 50000,
      principalMinor: 90000,
      firstDueDate: '2026-12-01',
      frequency: 'monthly',
    });
    expect(updated.downPaymentMinor).toBe(20000);
    expect(updated.finalPaymentMinor).toBe(50000);
    expect(updated.principalMinor).toBe(90000);
    expect(updated.paidInstallments).toBe(1);

    const cleared = await updateInstallmentPlan(repositories, plan.id, {
      accountId: created.id,
      concept: 'Cocina',
      totalMinor: 120000,
      installments: 6,
      firstDueDate: '2026-12-01',
      frequency: 'monthly',
    });
    expect(cleared.downPaymentMinor).toBeUndefined();
    expect(cleared.finalPaymentMinor).toBeUndefined();
    expect(cleared.principalMinor).toBeUndefined();
  });

  it('guarda la categoría del plan y la hereda cada cuota registrada', async () => {
    const repositories = memoryRepositories();
    const created = await account(repositories);
    const plan = await createInstallmentPlan(repositories, {
      accountId: created.id,
      concept: 'Sofá',
      category: 'Vivienda',
      totalMinor: 20000,
      installments: 2,
      firstDueDate: '2027-06-01',
      frequency: 'monthly',
    });

    expect(plan.category).toBe('Vivienda');
    const movement = await registerInstallment(repositories, plan.id);
    expect(movement.category).toBe('Vivienda');

    const updated = await updateInstallmentPlan(repositories, plan.id, {
      accountId: created.id,
      concept: 'Sofá',
      category: 'Compras',
      totalMinor: 20000,
      installments: 2,
      firstDueDate: '2027-06-01',
      frequency: 'monthly',
    });
    expect(updated.category).toBe('Compras');
  });

  it('registra la cuota con la fecha indicada o con la de vencimiento', async () => {
    const repositories = memoryRepositories();
    const created = await account(repositories);
    const plan = await createInstallmentPlan(repositories, {
      accountId: created.id,
      concept: 'Sofá',
      totalMinor: 20000,
      installments: 2,
      firstDueDate: '2027-06-01',
      frequency: 'monthly',
    });

    const today = await registerInstallment(repositories, plan.id, { date: '2026-11-29' });
    expect(today.date).toBe('2026-11-29');

    const due = await registerInstallment(repositories, plan.id);
    expect(due.date).toBe('2027-07-01');
  });

  it('rechaza importes personalizados inválidos al crear y editar', async () => {
    const repositories = memoryRepositories();
    const created = await account(repositories);
    const base = {
      accountId: created.id,
      concept: 'Cocina',
      totalMinor: 120000,
      installments: 6,
      firstDueDate: '2026-12-01',
      frequency: 'monthly' as const,
    };

    await expect(
      createInstallmentPlan(repositories, { ...base, downPaymentMinor: 0 }),
    ).rejects.toThrow(/entrada/);
    await expect(
      createInstallmentPlan(repositories, { ...base, principalMinor: 130000 }),
    ).rejects.toThrow(/capital/);
    await expect(
      createInstallmentPlan(repositories, {
        ...base,
        downPaymentMinor: 90000,
        finalPaymentMinor: 40000,
      }),
    ).rejects.toThrow(/entrada y el pago final/);

    const plan = await createInstallmentPlan(repositories, base);
    await expect(
      updateInstallmentPlan(repositories, plan.id, {
        ...base,
        downPaymentMinor: 100000,
        finalPaymentMinor: 30000,
      }),
    ).rejects.toThrow(/entrada y el pago final/);
    expect((await repositories.installments.get(plan.id))?.downPaymentMinor).toBeUndefined();
  });

  it('no reduce las cuotas por debajo de las ya pagadas', async () => {
    const repositories = memoryRepositories();
    const created = await account(repositories);
    const plan = await createInstallmentPlan(repositories, {
      accountId: created.id,
      concept: 'Portátil',
      totalMinor: 80000,
      installments: 4,
      paidInstallments: 3,
      firstDueDate: '2026-12-01',
      frequency: 'monthly',
    });

    await expect(
      updateInstallmentPlan(repositories, plan.id, {
        accountId: created.id,
        concept: 'Portátil',
        totalMinor: 80000,
        installments: 2,
        firstDueDate: '2026-12-01',
        frequency: 'monthly',
      }),
    ).rejects.toThrow(ValidationError);
    expect((await repositories.installments.get(plan.id))?.installments).toBe(4);
  });

  it('finaliza un plan sin borrar sus datos y lo reactiva', async () => {
    const repositories = memoryRepositories();
    const created = await account(repositories);
    const plan = await createInstallmentPlan(repositories, {
      accountId: created.id,
      concept: 'Portátil',
      totalMinor: 30000,
      installments: 3,
      firstDueDate: '2026-12-01',
      frequency: 'monthly',
    });

    const finished = await finishInstallmentPlan(repositories, plan.id, '2026-11-29');

    expect(finished.finishedAt).toBe('2026-11-29');
    expect(nextInstallment(finished)).toBeNull();
    expect((await repositories.installments.get(plan.id))?.finishedAt).toBe('2026-11-29');

    const reopened = await reopenInstallmentPlan(repositories, plan.id);

    expect(reopened.finishedAt).toBeUndefined();
    expect(nextInstallment(reopened)?.number).toBe(1);
  });

  it('no registra cuotas de un plan finalizado', async () => {
    const repositories = memoryRepositories();
    const created = await account(repositories);
    const plan = await createInstallmentPlan(repositories, {
      accountId: created.id,
      concept: 'Portátil',
      totalMinor: 30000,
      installments: 3,
      firstDueDate: '2026-12-01',
      frequency: 'monthly',
    });
    await finishInstallmentPlan(repositories, plan.id, '2026-11-29');

    await expect(registerInstallment(repositories, plan.id)).rejects.toThrow(/finalizado/);
  });

  it('rechaza una primera cuota inválida', async () => {
    const repositories = memoryRepositories();
    const created = await account(repositories);
    const plan = await createInstallmentPlan(repositories, {
      accountId: created.id,
      concept: 'Portátil',
      totalMinor: 30000,
      installments: 3,
      firstDueDate: '2026-12-01',
      frequency: 'monthly',
    });

    await expect(
      updateInstallmentPlanFirstDueDate(repositories, plan.id, '2026-13-01'),
    ).rejects.toThrow(ValidationError);
    expect((await repositories.installments.get(plan.id))?.firstDueDate).toBe('2026-12-01');
  });

  it('crea una recurrencia sin movimiento y con fin opcional', async () => {
    const repositories = memoryRepositories();
    const created = await account(repositories, 'USD');

    const recurrence = await createRecurrence(repositories, {
      accountId: created.id,
      type: 'expense',
      amountMinor: 1299,
      concept: 'Suscripción vídeo',
      category: 'Suscripciones',
      frequency: 'monthly',
      nextDate: '2026-12-15',
    });

    expect(recurrence.currency).toBe('USD');
    expect(recurrence.endDate).toBeNull();
    expect(recurrence.rateHistory).toEqual([
      { effectiveMonth: '2026-12', amountMinor: 1299, frequency: 'monthly' },
    ]);
    expect(await repositories.recurrences.list()).toHaveLength(1);
    expect(await repositories.movements.list()).toHaveLength(0);

    const withEnd = await createRecurrence(repositories, {
      accountId: created.id,
      type: 'income',
      amountMinor: 240000,
      concept: 'Nómina',
      category: 'Ingresos',
      frequency: 'monthly',
      nextDate: '2026-12-25',
      endDate: '2027-12-25',
    });
    expect(withEnd.endDate).toBe('2027-12-25');
  });

  it('rechaza recurrencias inválidas', async () => {
    const repositories = memoryRepositories();
    const created = await account(repositories);
    const base = {
      accountId: created.id,
      type: 'expense' as const,
      amountMinor: 1299,
      concept: 'Suscripción',
      category: 'Suscripciones',
      frequency: 'monthly' as const,
      nextDate: '2026-12-15',
    };

    await expect(createRecurrence(repositories, { ...base, amountMinor: 0 })).rejects.toThrow(
      /importe/,
    );
    await expect(createRecurrence(repositories, { ...base, concept: ' ' })).rejects.toThrow(
      /concepto/,
    );
    await expect(
      createRecurrence(repositories, { ...base, endDate: '2026-12-01' }),
    ).rejects.toThrow(/fecha de fin/);
    await expect(
      createRecurrence(repositories, { ...base, nextDate: '15/12/2026' }),
    ).rejects.toThrow(/fecha/);
    await expect(
      createRecurrence(repositories, { ...base, accountId: 'acc_missing' }),
    ).rejects.toThrow(/cuenta/);
    expect(await repositories.recurrences.list()).toHaveLength(0);
  });
});

describe('límites de gasto por categoría', () => {
  const TODAY = new Date(2026, 10, 18);

  function budget(overrides: Partial<CategoryBudget> = {}): CategoryBudget {
    return {
      id: 'budget-1',
      category: 'Alimentación',
      amountMinor: 40000,
      currency: 'EUR',
      period: 'monthly',
      createdAt: '2026-11-01T00:00:00.000Z',
      updatedAt: '2026-11-01T00:00:00.000Z',
      ...overrides,
    };
  }

  function expense(overrides: Partial<Movement> = {}): Movement {
    return {
      id: `mov-${Math.random().toString(36).slice(2)}`,
      accountId: 'acc-1',
      type: 'expense',
      amountMinor: 1000,
      currency: 'EUR',
      date: '2026-11-10',
      concept: 'Compra',
      category: 'Alimentación',
      createdAt: '2026-11-10T00:00:00.000Z',
      ...overrides,
    };
  }

  it('calcula el inicio del periodo natural', () => {
    expect(budgetPeriodStart('monthly', TODAY)).toEqual(new Date(2026, 10, 1));
    expect(budgetPeriodStart('weekly', TODAY)).toEqual(new Date(2026, 10, 16));
    expect(budgetPeriodStart('yearly', TODAY)).toEqual(new Date(2026, 0, 1));
  });

  it('construye el rango cerrado a hoy de cada periodo', () => {
    expect(periodRange('week', TODAY)).toEqual({
      startKey: '2026-11-16',
      endKey: '2026-11-18',
      label: 'Esta semana',
    });
    expect(periodRange('month', TODAY)).toEqual({
      startKey: '2026-11-01',
      endKey: '2026-11-18',
      label: 'Este mes',
    });
    expect(periodRange('year', TODAY)).toEqual({
      startKey: '2026-01-01',
      endKey: '2026-11-18',
      label: 'Este año',
    });
  });

  it('normaliza importes entre periodos con aritmética entera', () => {
    expect(normalizeLimitAmount(40000, 'monthly', 'yearly')).toBe(480000);
    expect(normalizeLimitAmount(40000, 'monthly', 'weekly')).toBe(9231);
    expect(normalizeLimitAmount(480000, 'yearly', 'monthly')).toBe(40000);
    expect(normalizeLimitAmount(9231, 'weekly', 'monthly')).toBe(40001);
    expect(normalizeLimitAmount(9231, 'weekly', 'yearly')).toBe(480012);
    expect(normalizeLimitAmount(40000, 'monthly', 'monthly')).toBe(40000);
  });

  it('normaliza el límite y la ventana de gasto al periodo elegido', () => {
    const weekly = categoryBudgetStatus(
      budget(),
      [
        expense({ amountMinor: 1000, date: '2026-11-17' }),
        expense({ amountMinor: 5000, date: '2026-11-10' }),
      ],
      TODAY,
      'week',
    );
    expect(weekly.limitMinor).toBe(9231);
    expect(weekly.spentMinor).toBe(1000);
    expect(weekly.remainingMinor).toBe(8231);
    expect(weekly.percent).toBe(11);

    const yearly = categoryBudgetStatus(
      budget(),
      [expense({ amountMinor: 9000, date: '2026-02-10' })],
      TODAY,
      'year',
    );
    expect(yearly.limitMinor).toBe(480000);
    expect(yearly.spentMinor).toBe(9000);
    expect(yearly.remainingMinor).toBe(471000);
  });

  it('agrega el desglose según el periodo elegido', () => {
    const movements = [
      expense({ amountMinor: 1000, date: '2026-11-17' }),
      expense({ amountMinor: 2000, date: '2026-11-10' }),
      expense({ amountMinor: 4000, date: '2026-01-15' }),
      expense({ amountMinor: 8000, date: '2026-11-19' }),
    ];
    expect(categoryTotals(movements, 'EUR', periodRange('week', TODAY)).totalMinor).toBe(1000);
    expect(categoryTotals(movements, 'EUR', periodRange('month', TODAY)).totalMinor).toBe(3000);
    expect(categoryTotals(movements, 'EUR', periodRange('year', TODAY)).totalMinor).toBe(7000);
  });

  it('ordena los mayores gastos del periodo por importe y calcula su peso', () => {
    const movements = [
      expense({ amountMinor: 4500, concept: 'Alquiler', date: '2026-11-10' }),
      expense({ amountMinor: 1500, concept: 'Compra', date: '2026-11-12' }),
      expense({ amountMinor: 9000, concept: 'Futuro', date: '2026-11-19' }),
      expense({ amountMinor: 8000, concept: 'Dólares', currency: 'USD' }),
      expense({ amountMinor: 7000, concept: 'Ingreso', type: 'income' }),
    ];
    const result = topExpenses(movements, 'EUR', periodRange('month', TODAY));
    expect(result.hasData).toBe(true);
    expect(result.count).toBe(2);
    expect(result.totalMinor).toBe(6000);
    expect(result.period).toBe('Este mes');
    expect(result.items.map((item) => item.concept)).toEqual(['Alquiler', 'Compra']);
    expect(result.items[0]).toMatchObject({
      concept: 'Alquiler',
      amountMinor: 4500,
      category: 'Alimentación',
      date: '2026-11-10',
      percent: 75,
    });
    expect(result.items[1]?.percent).toBe(25);
  });

  it('rompe los empates por fecha descendente', () => {
    const result = topExpenses(
      [
        expense({ amountMinor: 2000, concept: 'Antiguo', date: '2026-11-02' }),
        expense({ amountMinor: 2000, concept: 'Reciente', date: '2026-11-15' }),
      ],
      'EUR',
      periodRange('month', TODAY),
    );
    expect(result.items.map((item) => item.concept)).toEqual(['Reciente', 'Antiguo']);
    expect(result.items.map((item) => item.percent)).toEqual([50, 50]);
  });

  it('no inventa mayores gastos sin gastos en el periodo', () => {
    expect(
      topExpenses(
        [expense({ type: 'income' }), expense({ currency: 'USD' })],
        'EUR',
        periodRange('week', TODAY),
      ),
    ).toMatchObject({
      hasData: false,
      totalMinor: 0,
      count: 0,
      items: [],
      currency: 'EUR',
      period: 'Esta semana',
    });
  });

  it('suma solo gastos de la categoría, divisa y periodo', () => {
    const status = categoryBudgetStatus(
      budget(),
      [
        expense({ amountMinor: 30000 }),
        expense({ amountMinor: 5000, type: 'income' }),
        expense({ amountMinor: 2000, date: '2026-11-19' }),
        expense({ amountMinor: 10000, currency: 'USD' }),
        expense({ amountMinor: 2000, category: 'Ocio' }),
        expense({ amountMinor: 9000, date: '2026-10-31' }),
      ],
      TODAY,
    );
    expect(status.spentMinor).toBe(30000);
    expect(status.remainingMinor).toBe(10000);
    expect(status.percent).toBe(75);
    expect(status.state).toBe('ok');
  });

  it('marca riesgo al 80 % y excedido al 100 %', () => {
    expect(categoryBudgetStatus(budget(), [expense({ amountMinor: 31999 })], TODAY).state).toBe(
      'ok',
    );
    expect(categoryBudgetStatus(budget(), [expense({ amountMinor: 32000 })], TODAY).state).toBe(
      'risk',
    );
    expect(categoryBudgetStatus(budget(), [expense({ amountMinor: 40000 })], TODAY).state).toBe(
      'over',
    );
    const over = categoryBudgetStatus(budget(), [expense({ amountMinor: 43000 })], TODAY);
    expect(over.percent).toBe(108);
    expect(over.remainingMinor).toBe(-3000);
  });

  it('agrega límites del mismo periodo y divisa', () => {
    const summary = budgetSummary([
      categoryBudgetStatus(budget(), [expense({ amountMinor: 32000 })], TODAY),
      categoryBudgetStatus(
        budget({ id: 'budget-2', category: 'Ocio', amountMinor: 20000 }),
        [expense({ category: 'Ocio', amountMinor: 5000 })],
        TODAY,
      ),
    ]);
    expect(summary.limitMinor).toBe(60000);
    expect(summary.spentMinor).toBe(37000);
    expect(summary.remainingMinor).toBe(23000);
    expect(summary.percent).toBe(62);
    expect(summary.state).toBe('ok');
  });

  it('desglosa el gasto del mes y agrupa la cola en Otros', () => {
    const movements = Array.from({ length: 7 }, (_, index) =>
      expense({ category: `Cat ${index + 1}`, amountMinor: (index + 1) * 100 }),
    );
    const totals = categoryTotals(
      [
        ...movements,
        expense({ amountMinor: 5000, type: 'income' }),
        expense({ amountMinor: 5000, date: '2026-11-19' }),
        expense({ amountMinor: 5000, currency: 'USD' }),
      ],
      'EUR',
      periodRange('month', TODAY),
    );
    expect(totals.totalMinor).toBe(2800);
    expect(totals.items).toHaveLength(6);
    expect(totals.items[0]?.category).toBe('Cat 7');
    expect(totals.items[0]?.count).toBe(1);
    expect(totals.items[5]).toMatchObject({ category: 'Otros', amountMinor: 300, count: 2 });
  });

  it('devuelve un desglose vacío sin gastos', () => {
    expect(
      categoryTotals([expense({ type: 'income' })], 'EUR', periodRange('month', TODAY)),
    ).toEqual({
      totalMinor: 0,
      items: [],
    });
  });

  it('crea, recolorea y borra categorías del catálogo', async () => {
    const repositories = memoryRepositories();
    const created = await createCategory(repositories, { name: ' Mascotas ', color: 'olive' });
    expect(created.name).toBe('Mascotas');
    expect(created.color).toBe('olive');
    await expect(createCategory(repositories, { name: 'mascotas' })).rejects.toBeInstanceOf(
      ValidationError,
    );
    await expect(
      createCategory(repositories, { name: 'Otro', color: '#fff' as never }),
    ).rejects.toBeInstanceOf(ValidationError);
    const recolored = await updateCategoryColor(repositories, created.id, 'plum');
    expect(recolored.color).toBe('plum');
    await deleteCategory(repositories, created.id);
    expect(await repositories.categories.list()).toHaveLength(0);
  });

  it('exige reasignar antes de borrar una categoría en uso', async () => {
    const repositories = memoryRepositories();
    const source = await createCategory(repositories, { name: 'Comida', color: 'amber' });
    const target = await createCategory(repositories, { name: 'Casa', color: 'clay' });
    await repositories.movements.put(expense({ category: 'Comida', amountMinor: 1200 }));
    await createCategoryBudget(repositories, {
      category: 'Comida',
      amountMinor: 5000,
      currency: 'EUR',
      period: 'monthly',
    });

    await expect(deleteCategory(repositories, source.id)).rejects.toBeInstanceOf(ValidationError);
    await deleteCategory(repositories, source.id, target.id);

    const movements = await repositories.movements.list();
    expect(movements[0]?.category).toBe('Casa');
    const budgets = await repositories.categoryBudgets.list();
    expect(budgets[0]?.category).toBe('Casa');
    expect(await repositories.categories.list()).toHaveLength(1);
  });

  it('crea, actualiza y borra un límite con validación', async () => {
    const repositories = memoryRepositories();
    const created = await createCategoryBudget(repositories, {
      category: ' Ocio ',
      amountMinor: 20000,
      currency: 'eur',
      period: 'monthly',
    });
    expect(created.id).toMatch(/^budget_/);
    expect(created.category).toBe('Ocio');
    expect(created.currency).toBe('EUR');

    await expect(
      createCategoryBudget(repositories, {
        category: 'ocio',
        amountMinor: 10000,
        currency: 'EUR',
        period: 'weekly',
      }),
    ).rejects.toThrow(ValidationError);

    const otherCurrency = await createCategoryBudget(repositories, {
      category: 'Ocio',
      amountMinor: 10000,
      currency: 'USD',
      period: 'monthly',
    });
    expect(otherCurrency.currency).toBe('USD');

    const updated = await updateCategoryBudget(repositories, created.id, {
      amountMinor: 25000,
      period: 'yearly',
    });
    expect(updated.amountMinor).toBe(25000);
    expect(updated.period).toBe('yearly');

    await expect(
      updateCategoryBudget(repositories, created.id, { category: 'Ocio', currency: 'USD' }),
    ).rejects.toThrow(/Ya existe un límite/);

    await deleteCategoryBudget(repositories, created.id);
    expect(await repositories.categoryBudgets.get(created.id)).toBeUndefined();
    await expect(deleteCategoryBudget(repositories, created.id)).rejects.toThrow(NotFoundError);
  });

  it('rechaza importes no positivos y periodos inválidos', async () => {
    const repositories = memoryRepositories();
    await expect(
      createCategoryBudget(repositories, {
        category: 'Ocio',
        amountMinor: 0,
        currency: 'EUR',
        period: 'monthly',
      }),
    ).rejects.toThrow(/mayor que cero/);
    await expect(
      createCategoryBudget(repositories, {
        category: '',
        amountMinor: 100,
        currency: 'EUR',
        period: 'monthly',
      }),
    ).rejects.toThrow(/categoría es obligatoria/);
  });
});

const csvMapping: CsvMapping = {
  delimiter: ';',
  columns: { date: 0, concept: 1, amount: 2, type: null, category: null, currency: null },
  dateFormat: 'DD/MM/YYYY',
  amountFormat: 'locale',
};

function csvRow(overrides: Partial<CsvImportRow> = {}): CsvImportRow {
  return {
    line: 2,
    date: '2026-02-01',
    concept: 'Compra',
    amountMinor: 1250,
    currency: 'EUR',
    type: 'expense',
    category: 'Otros',
    error: null,
    ...overrides,
  };
}

describe('mapeos de importación CSV', () => {
  it('guarda, actualiza y elimina un mapeo por banco', async () => {
    const repositories = memoryRepositories();
    const saved = await saveCsvImportProfile(repositories, {
      id: 'bank:bbva',
      label: 'BBVA',
      bankId: 'bbva',
      mapping: csvMapping,
    });
    expect(saved.csvImportProfiles).toHaveLength(1);
    expect(saved.csvImportProfiles?.[0]?.label).toBe('BBVA');

    const updated = await saveCsvImportProfile(repositories, {
      id: 'bank:bbva',
      label: 'BBVA 2026',
      bankId: 'bbva',
      mapping: { ...csvMapping, amountFormat: 'plain' },
    });
    expect(updated.csvImportProfiles).toHaveLength(1);
    expect(updated.csvImportProfiles?.[0]?.label).toBe('BBVA 2026');
    expect(updated.csvImportProfiles?.[0]?.mapping.amountFormat).toBe('plain');

    const deleted = await deleteCsvImportProfile(repositories, 'bank:bbva');
    expect(deleted.csvImportProfiles).toEqual([]);
  });

  it('valida el nombre y las columnas obligatorias', async () => {
    const repositories = memoryRepositories();
    await expect(
      saveCsvImportProfile(repositories, { id: 'bank:bbva', label: ' ', mapping: csvMapping }),
    ).rejects.toThrow(/nombre del mapeo/);
    await expect(
      saveCsvImportProfile(repositories, {
        id: 'bank:bbva',
        label: 'BBVA',
        mapping: { ...csvMapping, columns: { ...csvMapping.columns, date: -1 } },
      }),
    ).rejects.toThrow(/columna de fecha/);
  });

  it('limita el número de mapeos guardados', async () => {
    const repositories = memoryRepositories();
    for (let index = 0; index < 20; index += 1) {
      await saveCsvImportProfile(repositories, {
        id: `bank:${index}`,
        label: `Banco ${index}`,
        mapping: csvMapping,
      });
    }
    await expect(
      saveCsvImportProfile(repositories, {
        id: 'bank:extra',
        label: 'Extra',
        mapping: csvMapping,
      }),
    ).rejects.toThrow(/como máximo 20/);
  });

  it('guarda el vínculo entre una fila y un movimiento existente', async () => {
    const repositories = memoryRepositories();
    const account = await createAccount(repositories, {
      name: 'Cuenta',
      type: 'personal',
      currency: 'EUR',
      initialBalanceMinor: 1000,
    });
    const movement = await recordMovement(repositories, {
      accountId: account.id,
      type: 'expense',
      amountMinor: 1250,
      concept: 'Compra supermercado',
      category: 'Alimentación',
      date: '2026-01-28',
    });

    const saved = await saveCsvImportLink(repositories, {
      accountId: account.id,
      movementId: movement.id,
      concept: 'Compra Www.amazon*123, Tarjeta 5489',
      amountMinor: 1250,
      type: 'expense',
      currency: 'EUR',
    });

    expect(saved.csvImportLinks).toHaveLength(1);
    expect(saved.csvImportLinks?.[0]).toMatchObject({
      accountId: account.id,
      movementId: movement.id,
      conceptKey: 'amazon',
      amountMinor: 1250,
      type: 'expense',
    });

    const removed = await deleteCsvImportLink(repositories, saved.csvImportLinks![0]!.id);
    expect(removed.csvImportLinks).toEqual([]);
  });

  it('guarda un vínculo con una recurrencia e importa la fila como pago', async () => {
    const repositories = memoryRepositories();
    const account = await createAccount(repositories, {
      name: 'Cuenta',
      type: 'personal',
      currency: 'EUR',
      initialBalanceMinor: 1000,
    });
    const recurrence = await createRecurrence(repositories, {
      accountId: account.id,
      type: 'expense',
      amountMinor: 350,
      concept: 'Simyo',
      category: 'Vivienda',
      frequency: 'monthly',
      nextDate: '2026-12-01',
    });

    const saved = await saveCsvImportLink(repositories, {
      accountId: account.id,
      recurrenceId: recurrence.id,
      concept: 'Recibo Simyo, Concepto: Simyo',
      amountMinor: 350,
      type: 'expense',
      currency: 'EUR',
    });
    expect(saved.csvImportLinks?.[0]).toMatchObject({
      recurrenceId: recurrence.id,
    });

    const result = await importMovements(repositories, {
      accountId: account.id,
      rows: [
        csvRow({
          date: '2026-12-01',
          concept: 'Recibo Simyo, Concepto: Simyo',
          amountMinor: 350,
          category: 'Vivienda',
          recurrenceId: recurrence.id,
        }),
      ],
    });

    expect(result).toEqual({ imported: 1, skipped: 0, rejected: 0 });
    const movements = await repositories.movements.listByAccount(account.id);
    expect(movements[0]?.recurrenceId).toBe(recurrence.id);
    const updated = await repositories.recurrences.get(recurrence.id);
    expect(updated?.nextDate).toBe('2027-01-01');
  });
});

describe('importMovements', () => {
  it('crea los movimientos de las filas válidas', async () => {
    const repositories = memoryRepositories();
    const account = await createAccount(repositories, {
      name: 'Cuenta',
      type: 'personal',
      currency: 'EUR',
      initialBalanceMinor: 1000,
    });
    const result = await importMovements(repositories, {
      accountId: account.id,
      rows: [csvRow(), csvRow({ line: 3, concept: 'Nómina', amountMinor: 200000, type: 'income' })],
    });
    expect(result).toEqual({ imported: 2, skipped: 0, rejected: 0 });
    const movements = await repositories.movements.listByAccount(account.id);
    expect(movements).toHaveLength(2);
    expect(movements.map((movement) => movement.concept)).toEqual(['Compra', 'Nómina']);
    expect(movements[0]).toMatchObject({
      type: 'expense',
      amountMinor: 1250,
      currency: 'EUR',
      category: 'Otros',
      memberId: null,
    });
  });

  it('omite los duplicados exactos ya guardados', async () => {
    const repositories = memoryRepositories();
    const account = await createAccount(repositories, {
      name: 'Cuenta',
      type: 'personal',
      currency: 'EUR',
      initialBalanceMinor: 1000,
    });
    await importMovements(repositories, { accountId: account.id, rows: [csvRow()] });
    const second = await importMovements(repositories, {
      accountId: account.id,
      rows: [csvRow({ concept: '  compra  ' })],
    });
    expect(second).toEqual({ imported: 0, skipped: 1, rejected: 0 });
    expect(await repositories.movements.listByAccount(account.id)).toHaveLength(1);
  });

  it('permite incluir un duplicado exacto confirmado por la persona', async () => {
    const repositories = memoryRepositories();
    const account = await createAccount(repositories, {
      name: 'Cuenta',
      type: 'personal',
      currency: 'EUR',
      initialBalanceMinor: 1000,
    });
    await importMovements(repositories, { accountId: account.id, rows: [csvRow()] });
    const second = await importMovements(repositories, {
      accountId: account.id,
      rows: [csvRow({ allowDuplicate: true })],
    });
    expect(second).toEqual({ imported: 1, skipped: 0, rejected: 0 });
    expect(await repositories.movements.listByAccount(account.id)).toHaveLength(2);
  });

  it('cuenta las filas omitidas por la persona como omitidas', async () => {
    const repositories = memoryRepositories();
    const account = await createAccount(repositories, {
      name: 'Cuenta',
      type: 'personal',
      currency: 'EUR',
      initialBalanceMinor: 1000,
    });
    const result = await importMovements(repositories, {
      accountId: account.id,
      rows: [csvRow({ skip: true })],
    });
    expect(result).toEqual({ imported: 0, skipped: 1, rejected: 0 });
    expect(await repositories.movements.listByAccount(account.id)).toHaveLength(0);
  });

  it('omite duplicados dentro del mismo lote', async () => {
    const repositories = memoryRepositories();
    const account = await createAccount(repositories, {
      name: 'Cuenta',
      type: 'personal',
      currency: 'EUR',
      initialBalanceMinor: 1000,
    });
    const result = await importMovements(repositories, {
      accountId: account.id,
      rows: [csvRow(), csvRow({ line: 3 })],
    });
    expect(result).toEqual({ imported: 1, skipped: 1, rejected: 0 });
  });

  it('rechaza filas con error, divisa distinta o cuenta inexistente', async () => {
    const repositories = memoryRepositories();
    const account = await createAccount(repositories, {
      name: 'Cuenta',
      type: 'personal',
      currency: 'EUR',
      initialBalanceMinor: 1000,
    });
    const result = await importMovements(repositories, {
      accountId: account.id,
      rows: [
        csvRow({ line: 2, error: 'La fecha no es válida' }),
        csvRow({ line: 3, currency: 'USD' }),
      ],
    });
    expect(result).toEqual({ imported: 0, skipped: 0, rejected: 2 });
    await expect(
      importMovements(repositories, { accountId: 'no-existe', rows: [csvRow()] }),
    ).rejects.toBeInstanceOf(ValidationError);
  });
});

describe('registro automático de pagos', () => {
  const today = new Date('2026-11-29T12:00:00.000Z');

  async function account(repositories: Repositories) {
    return createAccount(repositories, {
      name: 'Cuenta',
      type: 'personal',
      currency: 'EUR',
      initialBalanceMinor: 100000,
    });
  }

  async function recurrence(
    repositories: Repositories,
    accountId: string,
    overrides: Partial<Recurrence> = {},
  ) {
    const value: Recurrence = {
      id: 'rec-auto',
      accountId,
      type: 'expense',
      amountMinor: 1299,
      currency: 'EUR',
      concept: 'Vídeo',
      category: 'Suscripciones',
      frequency: 'monthly',
      nextDate: '2026-11-29',
      createdAt: '2026-10-01T00:00:00.000Z',
      ...overrides,
    };
    await repositories.recurrences.put(value);
    return value;
  }

  it('registra la ocurrencia de hoy con su fecha y avanza la próxima', async () => {
    const repositories = memoryRepositories();
    const created = await account(repositories);
    await recurrence(repositories, created.id);

    const movements = await registerDuePayments(repositories, { today });

    expect(movements).toHaveLength(1);
    expect(movements[0]).toMatchObject({
      id: 'mov_recurrence_rec-auto_2026-11-29',
      accountId: created.id,
      type: 'expense',
      amountMinor: 1299,
      currency: 'EUR',
      date: '2026-11-29',
      concept: 'Vídeo',
      category: 'Suscripciones',
      memberId: null,
      recurrenceId: 'rec-auto',
    });
    expect((await repositories.recurrences.get('rec-auto'))?.nextDate).toBe('2026-12-29');
  });

  it('recupera varias ocurrencias atrasadas en orden', async () => {
    const repositories = memoryRepositories();
    const created = await account(repositories);
    await recurrence(repositories, created.id, {
      nextDate: '2026-09-01',
      createdAt: '2026-08-01T00:00:00.000Z',
    });

    const movements = await registerDuePayments(repositories, { today });

    expect(movements.map((movement) => movement.date)).toEqual([
      '2026-09-01',
      '2026-10-01',
      '2026-11-01',
    ]);
    expect((await repositories.recurrences.get('rec-auto'))?.nextDate).toBe('2026-12-01');
  });

  it('registra una recurrencia de ingreso', async () => {
    const repositories = memoryRepositories();
    const created = await account(repositories);
    await recurrence(repositories, created.id, {
      id: 'rec-income',
      type: 'income',
      amountMinor: 250000,
      concept: 'Nómina',
      category: 'Ingresos',
    });

    const movements = await registerDuePayments(repositories, { today });

    expect(movements).toHaveLength(1);
    expect(movements[0]).toMatchObject({ type: 'income', amountMinor: 250000 });
  });

  it('no registra fechas futuras', async () => {
    const repositories = memoryRepositories();
    const created = await account(repositories);
    await recurrence(repositories, created.id, { nextDate: '2026-12-01' });

    expect(await registerDuePayments(repositories, { today })).toHaveLength(0);
    expect((await repositories.recurrences.get('rec-auto'))?.nextDate).toBe('2026-12-01');
  });

  it('omite recurrencias pausadas y planes finalizados o completados', async () => {
    const repositories = memoryRepositories();
    const created = await account(repositories);
    await recurrence(repositories, created.id, { paused: true });
    const finished = await createInstallmentPlan(repositories, {
      accountId: created.id,
      concept: 'Portátil',
      totalMinor: 40000,
      installments: 4,
      firstDueDate: '2026-09-10',
      frequency: 'monthly',
    });
    await finishInstallmentPlan(repositories, finished.id, '2026-11-01');
    const completed = await createInstallmentPlan(repositories, {
      accountId: created.id,
      concept: 'Móvil',
      totalMinor: 20000,
      installments: 2,
      firstDueDate: '2026-09-10',
      frequency: 'monthly',
      paidInstallments: 1,
    });
    await repositories.installments.put({
      ...completed,
      paidInstallments: completed.installments,
    });

    expect(await registerDuePayments(repositories, { today })).toHaveLength(0);
  });

  it('omite cuentas archivadas o inexistentes', async () => {
    const repositories = memoryRepositories();
    const created = await account(repositories);
    await recurrence(repositories, created.id, { id: 'rec-archived' });
    await repositories.accounts.put({ ...created, archivedAt: '2026-11-01' });
    await recurrence(repositories, 'missing-account', { id: 'rec-missing' });

    expect(await registerDuePayments(repositories, { today })).toHaveLength(0);
  });

  it('registra hasta la fecha de fin y elimina la recurrencia', async () => {
    const repositories = memoryRepositories();
    const created = await account(repositories);
    await recurrence(repositories, created.id, {
      nextDate: '2026-10-01',
      endDate: '2026-11-01',
    });

    const movements = await registerDuePayments(repositories, { today });

    expect(movements.map((movement) => movement.date)).toEqual([
      '2026-10-01',
      '2026-11-01',
    ]);
    expect(await repositories.recurrences.get('rec-auto')).toBeUndefined();
  });

  it('registra las cuotas vencidas y deja las futuras pendientes', async () => {
    const repositories = memoryRepositories();
    const created = await account(repositories);
    const plan = await createInstallmentPlan(repositories, {
      accountId: created.id,
      concept: 'Portátil',
      totalMinor: 40000,
      installments: 4,
      firstDueDate: '2026-09-10',
      frequency: 'monthly',
    });
    // Simula un plan creado antes de los vencimientos que se van a recuperar.
    await repositories.installments.put({
      ...plan,
      paidInstallments: 0,
      createdAt: '2026-08-01T00:00:00.000Z',
    });

    const movements = await registerDuePayments(repositories, { today });

    expect(movements.map((movement) => movement.date)).toEqual([
      '2026-09-10',
      '2026-10-10',
      '2026-11-10',
    ]);
    expect(movements[0]).toMatchObject({
      amountMinor: 10000,
      concept: 'Portátil · cuota 1/4',
      category: 'Plazos',
      installmentPlanId: plan.id,
    });
    expect(movements[0]?.id).toBe(`mov_installment_${plan.id}_1`);
    expect((await repositories.installments.get(plan.id))?.paidInstallments).toBe(3);
  });

  it('salta las ocurrencias anteriores al alta de la recurrencia', async () => {
    const repositories = memoryRepositories();
    const created = await account(repositories);
    await recurrence(repositories, created.id, {
      nextDate: '2026-09-01',
      createdAt: '2026-11-29T00:00:00.000Z',
    });

    const movements = await registerDuePayments(repositories, { today });

    expect(movements).toHaveLength(0);
    expect((await repositories.recurrences.get('rec-auto'))?.nextDate).toBe('2026-12-01');
  });

  it('materializa la ocurrencia del mismo día del alta', async () => {
    const repositories = memoryRepositories();
    const created = await account(repositories);
    await recurrence(repositories, created.id, {
      nextDate: '2026-11-29',
      createdAt: '2026-11-29T00:00:00.000Z',
    });

    const movements = await registerDuePayments(repositories, { today });

    expect(movements.map((movement) => movement.date)).toEqual(['2026-11-29']);
    expect((await repositories.recurrences.get('rec-auto'))?.nextDate).toBe('2026-12-29');
  });

  it('recupera solo las ocurrencias posteriores al alta de la recurrencia', async () => {
    const repositories = memoryRepositories();
    const created = await account(repositories);
    await recurrence(repositories, created.id, {
      nextDate: '2026-09-01',
      createdAt: '2026-10-15T00:00:00.000Z',
    });

    const movements = await registerDuePayments(repositories, { today });

    expect(movements.map((movement) => movement.date)).toEqual(['2026-11-01']);
    expect((await repositories.recurrences.get('rec-auto'))?.nextDate).toBe('2026-12-01');
  });

  it('avanza el progreso de un plan sin movimientos anteriores al alta', async () => {
    const repositories = memoryRepositories();
    const created = await account(repositories);
    const plan = await createInstallmentPlan(repositories, {
      accountId: created.id,
      concept: 'Coche',
      totalMinor: 40000,
      installments: 4,
      firstDueDate: '2026-09-10',
      frequency: 'monthly',
    });
    await repositories.installments.put({
      ...plan,
      paidInstallments: 0,
      createdAt: '2026-11-29T00:00:00.000Z',
    });

    const movements = await registerDuePayments(repositories, { today });

    expect(movements).toHaveLength(0);
    expect((await repositories.installments.get(plan.id))?.paidInstallments).toBe(3);

    const later = await registerDuePayments(repositories, {
      today: new Date('2026-12-10T12:00:00.000Z'),
    });

    expect(later.map((movement) => movement.date)).toEqual(['2026-12-10']);
  });

  it('crea un plan con las cuotas anteriores al alta ya pagadas', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-11-30T12:00:00.000Z'));
    try {
      const repositories = memoryRepositories();
      const created = await account(repositories);
      const plan = await createInstallmentPlan(repositories, {
        accountId: created.id,
        concept: 'Coche',
        totalMinor: 600000,
        installments: 60,
        firstDueDate: '2024-11-10',
        frequency: 'monthly',
      });

      expect(plan.paidInstallments).toBe(25);
      expect(nextInstallment(plan)?.dueDate).toBe('2026-12-10');
    } finally {
      vi.useRealTimers();
    }
  });

  it('crea una recurrencia con la próxima fecha desde el alta', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-11-30T12:00:00.000Z'));
    try {
      const repositories = memoryRepositories();
      const created = await account(repositories);
      const recurrence = await createRecurrence(repositories, {
        accountId: created.id,
        type: 'expense',
        amountMinor: 1000,
        concept: 'Suscripción',
        category: 'Suscripciones',
        frequency: 'monthly',
        nextDate: '2026-09-01',
      });

      expect(recurrence.nextDate).toBe('2026-12-01');
    } finally {
      vi.useRealTimers();
    }
  });

  it('rechaza una recurrencia sin ocurrencias desde el alta', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-11-30T12:00:00.000Z'));
    try {
      const repositories = memoryRepositories();
      const created = await account(repositories);

      await expect(
        createRecurrence(repositories, {
          accountId: created.id,
          type: 'expense',
          amountMinor: 1000,
          concept: 'Antigua',
          category: 'Suscripciones',
          frequency: 'monthly',
          nextDate: '2026-09-01',
          endDate: '2026-10-01',
        }),
      ).rejects.toThrow(/no tiene ocurrencias/);
    } finally {
      vi.useRealTimers();
    }
  });

  it('ajusta la próxima fecha al editar una recurrencia anterior al alta', async () => {
    const repositories = memoryRepositories();
    const created = await account(repositories);
    await repositories.recurrences.put({
      id: 'rec-edit',
      accountId: created.id,
      type: 'expense',
      amountMinor: 1000,
      currency: 'EUR',
      concept: 'Suscripción',
      category: 'Suscripciones',
      frequency: 'monthly',
      nextDate: '2026-12-01',
      createdAt: '2026-11-01T00:00:00.000Z',
    });

    const updated = await updateRecurrence(repositories, 'rec-edit', {
      type: 'expense',
      amountMinor: 1000,
      concept: 'Suscripción',
      category: 'Suscripciones',
      frequency: 'monthly',
      nextDate: '2026-09-01',
    });

    expect(updated.nextDate).toBe('2026-11-01');
  });

  it('ajusta la repetición de un movimiento creada con fecha pasada', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-11-30T12:00:00.000Z'));
    try {
      const repositories = memoryRepositories();
      const created = await account(repositories);
      const movement = await recordMovement(repositories, {
        accountId: created.id,
        type: 'expense',
        amountMinor: 1000,
        date: '2026-09-15',
        concept: 'Coche',
        category: 'Transporte',
        repeat: { frequency: 'monthly' },
      });

      const recurrence = movement.recurrenceId
        ? await repositories.recurrences.get(movement.recurrenceId)
        : undefined;
      expect(recurrence?.nextDate).toBe('2026-12-15');
    } finally {
      vi.useRealTimers();
    }
  });

  it('es idempotente al repetir la comprobación', async () => {
    const repositories = memoryRepositories();
    const created = await account(repositories);
    await recurrence(repositories, created.id);

    expect(await registerDuePayments(repositories, { today })).toHaveLength(1);
    expect(await registerDuePayments(repositories, { today })).toHaveLength(0);
    expect(await repositories.movements.list()).toHaveLength(1);
  });

  it('no duplica si el pago ya se registró a mano', async () => {
    const repositories = memoryRepositories();
    const created = await account(repositories);
    await recurrence(repositories, created.id);
    await payRecurrence(repositories, 'rec-auto', { date: '2026-11-29' });

    expect(await registerDuePayments(repositories, { today })).toHaveLength(0);
    expect(await repositories.movements.list()).toHaveLength(1);
  });
});

describe('partidas previstas manuales', () => {
  const account: Account = {
    id: 'acc-pln',
    name: 'Cuenta diaria',
    type: 'personal',
    currency: 'EUR',
    initialBalanceMinor: 100000,
    includeInTotal: true,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  };

  async function setup() {
    const repositories = memoryRepositories();
    await repositories.accounts.put(account);
    return repositories;
  }

  it('crea, edita y elimina una partida pendiente', async () => {
    const repositories = await setup();
    const created = await createPlannedMovement(repositories, {
      accountId: 'acc-pln',
      type: 'expense',
      amountMinor: 4500,
      date: '2026-11-25',
      concept: 'Cena de equipo',
      category: 'Ocio',
      note: 'Con Ana',
    });
    expect(created.id).toMatch(/^pln_/);
    expect(created.currency).toBe('EUR');

    const updated = await updatePlannedMovement(repositories, created.id, {
      accountId: 'acc-pln',
      type: 'income',
      amountMinor: 5000,
      date: '2026-11-26',
      concept: 'Devolución',
      category: 'Ingresos',
    });
    expect(updated).toMatchObject({
      id: created.id,
      type: 'income',
      amountMinor: 5000,
      concept: 'Devolución',
    });
    expect(await repositories.plannedMovements.get(created.id)).toEqual(updated);

    await deletePlannedMovement(repositories, created.id);
    expect(await repositories.plannedMovements.get(created.id)).toBeUndefined();
  });

  it('valida cuenta, importe, concepto, categoría y fecha', async () => {
    const repositories = await setup();
    const base = {
      accountId: 'acc-pln',
      type: 'expense' as const,
      amountMinor: 1000,
      date: '2026-11-25',
      concept: 'Cena',
      category: 'Ocio',
    };
    await expect(
      createPlannedMovement(repositories, { ...base, accountId: 'no-existe' }),
    ).rejects.toBeInstanceOf(ValidationError);
    await expect(
      createPlannedMovement(repositories, { ...base, amountMinor: 0 }),
    ).rejects.toBeInstanceOf(ValidationError);
    await expect(
      createPlannedMovement(repositories, { ...base, concept: '   ' }),
    ).rejects.toBeInstanceOf(ValidationError);
    await expect(
      createPlannedMovement(repositories, { ...base, category: '' }),
    ).rejects.toBeInstanceOf(ValidationError);
    await expect(
      createPlannedMovement(repositories, { ...base, date: '2026-13-01' }),
    ).rejects.toBeInstanceOf(ValidationError);
  });

  it('marca la partida con un movimiento determinista e idempotente', async () => {
    const repositories = await setup();
    const created = await createPlannedMovement(repositories, {
      accountId: 'acc-pln',
      type: 'expense',
      amountMinor: 4500,
      date: '2026-11-25',
      concept: 'Cena de equipo',
      category: 'Ocio',
      note: 'Con Ana',
    });

    const movement = await settlePlannedMovement(repositories, created.id, {
      date: '2026-11-30',
    });
    expect(movement).toMatchObject({
      id: plannedMovementMoveId(created.id),
      accountId: 'acc-pln',
      type: 'expense',
      amountMinor: 4500,
      date: '2026-11-30',
      concept: 'Cena de equipo',
      category: 'Ocio',
      note: 'Con Ana',
    });
    expect((await repositories.movements.list()).length).toBe(1);

    const again = await settlePlannedMovement(repositories, created.id, {
      date: '2026-12-01',
    });
    expect(again).toEqual(movement);
    expect((await repositories.movements.list()).length).toBe(1);

    await expect(deletePlannedMovement(repositories, created.id)).rejects.toBeInstanceOf(
      ValidationError,
    );

    await unsettlePlannedMovement(repositories, created.id);
    expect(await repositories.movements.get(movement.id)).toBeUndefined();
    await deletePlannedMovement(repositories, created.id);
    expect(await repositories.plannedMovements.get(created.id)).toBeUndefined();
  });

  it('atribuye el marcado al miembro actual en una cuenta conjunta', async () => {
    const repositories = memoryRepositories();
    await repositories.accounts.put({
      ...account,
      type: 'joint',
      members: [{ id: 'mem-marta', name: 'Marta', role: 'admin' }],
    });
    const created = await createPlannedMovement(repositories, {
      accountId: 'acc-pln',
      type: 'income',
      amountMinor: 18000,
      date: '2026-11-28',
      concept: 'Devolución',
      category: 'Ingresos',
    });
    const movement = await settlePlannedMovement(repositories, created.id, {
      date: '2026-11-30',
      currentMemberName: 'Marta',
    });
    expect(movement.memberId).toBe('mem-marta');
  });
});

describe('contactos', () => {
  it('genera códigos legibles y valida su formato', () => {
    const code = generateContactCode((bytes) => {
      bytes.fill(0);
      return bytes;
    });
    expect(code).toBe('0000-0000');
    expect(isContactCode(code)).toBe(true);
    expect(isContactCode('1234-5678')).toBe(true);
    expect(isContactCode('12345678')).toBe(true);
    expect(isContactCode('1234')).toBe(false);
    expect(isContactCode('AAAA-AAAA')).toBe(false);
  });

  it('codifica y decodifica la invitación en token y en URL', () => {
    const token = createContactInviteToken({ name: 'Lucía Ñ', code: '1234-5678' });
    expect(parseContactInvite(token)).toEqual({ name: 'Lucía Ñ', code: '1234-5678' });
    expect(
      parseContactInvite('akari://contact?name=Luc%C3%ADa%20%C3%91&code=1234-5678'),
    ).toEqual({ name: 'Lucía Ñ', code: '1234-5678' });
    expect(parseContactInvite('AK1-no-es-valido')).toBeNull();
    expect(parseContactInvite('')).toBeNull();
  });

  it('añade contactos pendientes, evita duplicados y permite eliminarlos', async () => {
    const repositories = memoryRepositories();
    const contact = await createContact(repositories, {
      name: 'Ana',
      inviteCode: '1234-5678',
      source: 'qr',
    });

    expect(contact.status).toBe('pending');
    expect(contact.source).toBe('qr');
    expect(contact.nameResolved).toBe(true);
    expect(await repositories.contacts.list()).toEqual([contact]);
    await expect(
      createContact(repositories, {
        name: 'Ana otra vez',
        inviteCode: '12345678',
        source: 'code',
      }),
    ).rejects.toBeInstanceOf(ValidationError);

    await deleteContact(repositories, contact.id);
    expect(await repositories.contacts.list()).toHaveLength(0);
  });

  it('deja el nombre pendiente cuando solo hay código', async () => {
    const repositories = memoryRepositories();
    const contact = await createContact(repositories, {
      inviteCode: '9876-5432',
      source: 'code',
    });

    expect(contact.name).toBe('9876-5432');
    expect(contact.nameResolved).toBe(false);
  });

  it('rechaza códigos inválidos y nombres demasiado largos', async () => {
    const repositories = memoryRepositories();
    await expect(
      createContact(repositories, {
        name: 'x'.repeat(41),
        inviteCode: '1234-5678',
        source: 'code',
      }),
    ).rejects.toBeInstanceOf(ValidationError);
    await expect(
      createContact(repositories, { name: 'Ana', inviteCode: 'nope', source: 'code' }),
    ).rejects.toBeInstanceOf(ValidationError);
    expect(await repositories.contacts.list()).toHaveLength(0);
  });
});

describe('saldo anclado de cuentas', () => {
  it('actualiza el saldo como anclaje del día y conserva el historial', async () => {
    const repositories = memoryRepositories();
    const account = await createAccount(repositories, {
      name: 'Nómina',
      type: 'personal',
      currency: 'EUR',
      initialBalanceMinor: 100000,
    });
    await repositories.movements.put({
      id: 'spent',
      accountId: account.id,
      type: 'expense',
      amountMinor: 10000,
      currency: 'EUR',
      date: '2026-11-01',
      concept: 'Cena',
      category: 'Ocio',
      createdAt: '2026-11-01T08:00:00.000Z',
    });
    const today = new Date('2026-11-29T12:00:00.000Z');
    const updated = await updateAccount(
      repositories,
      account.id,
      { initialBalanceMinor: 50000 },
      { today },
    );

    expect(updated.initialBalanceMinor).toBe(100000);
    expect(updated.balanceAnchors).toEqual([
      { date: '2026-11-29', at: expect.any(String), amountMinor: 50000 },
    ]);
    const movements = await repositories.movements.listByAccount(account.id);
    expect(calculateAccountBalance(updated, movements, '2026-11-29').minor).toBe(50000);
    expect(calculateAccountBalance(updated, movements, '2026-11-01').minor).toBe(90000);
  });

  it('no crea anclaje si el saldo no cambia ni al editar otros datos', async () => {
    const repositories = memoryRepositories();
    const account = await createAccount(repositories, {
      name: 'Nómina',
      type: 'personal',
      currency: 'EUR',
      initialBalanceMinor: 100000,
    });
    await repositories.movements.put({
      id: 'spent',
      accountId: account.id,
      type: 'expense',
      amountMinor: 10000,
      currency: 'EUR',
      date: '2026-11-01',
      concept: 'Cena',
      category: 'Ocio',
      createdAt: '2026-11-01T08:00:00.000Z',
    });

    const unchanged = await updateAccount(repositories, account.id, {
      initialBalanceMinor: 90000,
      name: 'Renombrada',
    });
    expect(unchanged.name).toBe('Renombrada');
    expect(unchanged.balanceAnchors).toBeUndefined();

    const firstAnchor = await updateAccount(
      repositories,
      account.id,
      { initialBalanceMinor: 50000 },
      { today: new Date('2026-11-10T12:00:00.000Z') },
    );
    const renamed = await updateAccount(repositories, account.id, {
      initialBalanceMinor: 50000,
      name: 'Otra vez',
    });
    expect(firstAnchor.balanceAnchors).toHaveLength(1);
    expect(renamed.balanceAnchors).toHaveLength(1);
    expect(renamed.name).toBe('Otra vez');
  });

  it('admite varios anclajes sucesivos y movimientos posteriores del mismo día', async () => {
    const repositories = memoryRepositories();
    const account = await createAccount(repositories, {
      name: 'Nómina',
      type: 'personal',
      currency: 'EUR',
      initialBalanceMinor: 100000,
    });
    await repositories.movements.put({
      id: 'spent',
      accountId: account.id,
      type: 'expense',
      amountMinor: 10000,
      currency: 'EUR',
      date: '2026-11-01',
      concept: 'Cena',
      category: 'Ocio',
      createdAt: '2026-11-01T08:00:00.000Z',
    });
    await updateAccount(
      repositories,
      account.id,
      { initialBalanceMinor: 50000 },
      { today: new Date('2026-11-10T12:00:00.000Z') },
    );
    const second = await updateAccount(
      repositories,
      account.id,
      { initialBalanceMinor: -2500 },
      { today: new Date('2026-11-20T12:00:00.000Z') },
    );
    expect(second.balanceAnchors).toHaveLength(2);
    const beforeNewMovement = await repositories.movements.listByAccount(account.id);
    expect(calculateAccountBalance(second, beforeNewMovement, '2026-11-15').minor).toBe(50000);
    expect(calculateAccountBalance(second, beforeNewMovement, '2026-11-20').minor).toBe(-2500);

    const movement = await recordMovement(repositories, {
      accountId: account.id,
      type: 'expense',
      amountMinor: 500,
      date: '2026-11-20',
      concept: 'Café',
      category: 'Ocio',
    });
    const movements = await repositories.movements.listByAccount(account.id);
    expect(movement.date).toBe('2026-11-20');
    expect(calculateAccountBalance(second, movements, '2026-11-20').minor).toBe(-3000);
  });

  it('rechaza un saldo no entero y mantiene el saldo inicial mayor que cero al crear', async () => {
    const repositories = memoryRepositories();
    const account = await createAccount(repositories, {
      name: 'Nómina',
      type: 'personal',
      currency: 'EUR',
      initialBalanceMinor: 100000,
    });
    await expect(
      updateAccount(repositories, account.id, { initialBalanceMinor: 12.5 }),
    ).rejects.toBeInstanceOf(ValidationError);
    await expect(
      createAccount(repositories, {
        name: 'Vacía',
        type: 'personal',
        currency: 'EUR',
        initialBalanceMinor: 0,
      }),
    ).rejects.toThrow(/saldo inicial/);
  });

  it('refleja el anclaje en la gráfica mensual del resumen sin alterar el gasto', async () => {
    const repositories = memoryRepositories();
    const account = await createAccount(repositories, {
      name: 'Nómina',
      type: 'personal',
      currency: 'EUR',
      initialBalanceMinor: 100000,
    });
    await repositories.movements.put({
      id: 'spent',
      accountId: account.id,
      type: 'expense',
      amountMinor: 10000,
      currency: 'EUR',
      date: '2026-11-01',
      concept: 'Cena',
      category: 'Ocio',
      createdAt: '2026-11-01T08:00:00.000Z',
    });
    await updateAccount(
      repositories,
      account.id,
      { initialBalanceMinor: 50000 },
      { today: new Date('2026-11-10T12:00:00.000Z') },
    );

    const overview = await getOverview(repositories, new Date('2026-11-29T12:00:00.000Z'));
    expect(overview.totalBalances).toEqual([{ minor: 50000, currency: 'EUR' }]);
    expect(overview.balancesByAccount[account.id]?.minor).toBe(50000);
    expect(overview.month.days[9]?.balanceMinor).toBe(50000);
    expect(overview.month.expenseMinor).toBe(10000);
    expect(overview.month.netMinor).toBe(-10000);
  });
});
