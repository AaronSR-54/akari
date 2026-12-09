import { addDays, addMonths, endOfMonth, format, parseISO } from 'date-fns';
import { aggregateBalances } from './accounts.js';
import { addFrequency, installmentAmounts, installmentDueDate } from './recurrence.js';
import { frequencyLabel, paymentMovementId, plannedMovementMoveId } from './services.js';
import type {
  Account,
  InstallmentPlan,
  Movement,
  MovementType,
  PlannedMovement,
  Recurrence,
} from './types.js';

export type PlannerEntryStatus = 'paid' | 'pending' | 'overdue';
export type PlannerEntryKind = 'recurrence' | 'installment' | 'planned';

/** Una ocurrencia de pago prevista, pagada o vencida dentro de un mes. */
export type PlannerEntry = {
  /** Identificador estable de la ocurrencia dentro del mes. */
  key: string;
  kind: PlannerEntryKind;
  entityId: string;
  accountId: string;
  accountName: string;
  concept: string;
  category: string;
  date: string;
  amountMinor: number;
  currency: string;
  type: MovementType;
  status: PlannerEntryStatus;
  /** Movimiento que registró la ocurrencia, si ya está pagada. */
  movementId?: string;
  /** Solo la ocurrencia pendiente más antigua de cada entidad es accionable. */
  actionable: boolean;
  /** Frecuencia o número de cuota para la línea secundaria. */
  detail: string;
};

export type PlannerCurrencyTotals = {
  currency: string;
  expensesMinor: number;
  incomesMinor: number;
  netMinor: number;
};

export type PlannerCash = {
  currency: string;
  /** Saldo al empezar el mes, después de los pendientes de meses anteriores. */
  previousBalanceMinor: number;
  pendingExpensesMinor: number;
  pendingIncomesMinor: number;
  /** Ingresos ya registrados en el mes; ya están dentro del saldo. */
  incomeReceivedMinor: number;
  /** Saldo al terminar el mes tras aplicar sus pendientes. */
  balanceAfterMinor: number;
  /** Importe que falta; 0 si el resultado es positivo. */
  shortfallMinor: number;
};

/** Saldo de caja al cerrar un día concreto del mes planificado. */
export type PlannerCashDay = {
  date: string;
  inflowsMinor: number;
  outflowsMinor: number;
  /** Saldo al cerrar el día; la serie empieza hoy en el mes actual. */
  balanceMinor: number;
  negative: boolean;
};

/** Serie diaria de caja de una divisa, con su punto más bajo. */
export type PlannerCashSeries = {
  currency: string;
  /** Saldo efectivo al empezar la serie, incluidos los vencidos arrastrados. */
  openingBalanceMinor: number;
  days: PlannerCashDay[];
  minimum: { date: string; balanceMinor: number } | null;
};

export type PlannerMonth = {
  /** Mes en formato `YYYY-MM`. */
  month: string;
  entries: PlannerEntry[];
  totals: PlannerCurrencyTotals[];
  /** Resumen de caja del mes actual y los futuros; vacío en meses pasados. */
  cash: PlannerCash[];
  /** Serie diaria de caja para el calendario; vacía en meses pasados. */
  cashSeries: PlannerCashSeries[];
  past: boolean;
};

export type PlannerRange = {
  firstMonth: string;
  lastMonth: string;
};

export type PlannerSource = {
  today: string;
  accounts: Account[];
  recurrences: Recurrence[];
  plans: InstallmentPlan[];
  plannedMovements: PlannedMovement[];
  movements: Movement[];
};

const MONTH_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;
const MAX_PLANNER_OCCURRENCES = 500;

function monthOf(date: string): string {
  return date.slice(0, 7);
}

function monthStart(month: string): string {
  return `${month}-01`;
}

function monthEnd(month: string): string {
  return format(endOfMonth(parseISO(monthStart(month))), 'yyyy-MM-dd');
}

function addMonthsToMonth(month: string, amount: number): string {
  return format(addMonths(parseISO(monthStart(month)), amount), 'yyyy-MM');
}

/** Meses navegables: desde el primer dato vinculado hasta doce meses después de hoy. */
export function plannerMonthRange(source: PlannerSource): PlannerRange {
  const current = monthOf(source.today);
  const candidates = [current];
  for (const movement of source.movements) {
    if (movement.recurrenceId || movement.installmentPlanId) {
      candidates.push(monthOf(movement.date));
    }
  }
  for (const plan of source.plans) {
    candidates.push(monthOf(plan.firstDueDate));
  }
  for (const recurrence of source.recurrences) {
    candidates.push(monthOf(recurrence.createdAt));
  }
  for (const planned of source.plannedMovements) {
    candidates.push(monthOf(planned.date));
  }
  candidates.sort();
  return { firstMonth: candidates[0] ?? current, lastMonth: addMonthsToMonth(current, 12) };
}

/** Mes válido dentro del rango; si no lo es, cae al mes actual. */
export function clampPlannerMonth(
  month: string | null | undefined,
  range: PlannerRange,
  today: string,
): string {
  if (!month || !MONTH_PATTERN.test(month)) return monthOf(today);
  if (month < range.firstMonth || month > range.lastMonth) return monthOf(today);
  return month;
}

export function shiftPlannerMonth(month: string, amount: number): string {
  return addMonthsToMonth(month, amount);
}

export function isPlannerMonthInRange(month: string, range: PlannerRange): boolean {
  return MONTH_PATTERN.test(month) && month >= range.firstMonth && month <= range.lastMonth;
}

/**
 * Detecta el movimiento que registró una ocurrencia concreta. Primero busca el
 * identificador determinista que usan los registros automáticos y manuales; si
 * no existe, acepta un movimiento de la misma entidad con la fecha esperada.
 */
export function findPlannerMovement(
  movements: Movement[],
  kind: 'recurrence' | 'installment',
  entityId: string,
  occurrence: string | number,
  expectedDate: string,
): Movement | undefined {
  const expectedId = paymentMovementId(kind, entityId, occurrence);
  const byId = movements.find((movement) => movement.id === expectedId);
  if (byId) return byId;
  return movements.find((movement) =>
    kind === 'recurrence'
      ? movement.recurrenceId === entityId && movement.date === expectedDate
      : movement.installmentPlanId === entityId && movement.date === expectedDate,
  );
}

function installmentNumberFromMovement(movement: Movement, planId: string): number | null {
  const prefix = `mov_installment_${planId}_`;
  if (!movement.id.startsWith(prefix)) return null;
  const suffix = movement.id.slice(prefix.length);
  if (!/^\d+$/.test(suffix)) return null;
  const number = Number(suffix);
  return number > 0 ? number : null;
}

/**
 * Fecha de la ocurrencia que registró un movimiento. Los pagos creados por la
 * app codifican la fecha prevista en el identificador determinista, así que un
 * pago anticipado sigue perteneciendo a su mes de previsión. Los movimientos
 * antiguos o importados caen a su propia fecha.
 */
function recurrenceOccurrenceDate(movement: Movement, recurrenceId: string): string {
  const prefix = `mov_recurrence_${recurrenceId}_`;
  if (movement.id.startsWith(prefix)) {
    const suffix = movement.id.slice(prefix.length);
    if (/^\d{4}-\d{2}-\d{2}$/.test(suffix)) return suffix;
  }
  return movement.date;
}

function buildMonthEntries(source: PlannerSource & { month: string }): PlannerEntry[] {
  const current = monthOf(source.today);
  const past = source.month < current;
  const start = monthStart(source.month);
  const end = monthEnd(source.month);
  const accounts = new Map(source.accounts.map((account) => [account.id, account]));
  const recurrences = new Map(source.recurrences.map((item) => [item.id, item]));
  const plans = new Map(source.plans.map((item) => [item.id, item]));
  const entries = new Map<string, PlannerEntry>();
  const dates = new Set<string>();

  const accountName = (accountId: string) => accounts.get(accountId)?.name ?? '—';

  const addEntry = (entry: PlannerEntry) => {
    if (entries.has(entry.key)) return;
    const dateKey = `${entry.kind}|${entry.entityId}|${entry.date}`;
    if (dates.has(dateKey)) return;
    entries.set(entry.key, entry);
    dates.add(dateKey);
  };

  // Historial real: movimientos ya vinculados a una recurrencia o a un plan.
  for (const movement of source.movements) {
    if (movement.recurrenceId) {
      const occurrenceDate = recurrenceOccurrenceDate(movement, movement.recurrenceId);
      if (occurrenceDate < start || occurrenceDate > end) continue;
      const recurrence = recurrences.get(movement.recurrenceId);
      addEntry({
        key: `recurrence:${movement.recurrenceId}:${occurrenceDate}`,
        kind: 'recurrence',
        entityId: movement.recurrenceId,
        accountId: movement.accountId,
        accountName: accountName(movement.accountId),
        concept: movement.concept,
        category: movement.category,
        date: occurrenceDate,
        amountMinor: movement.amountMinor,
        currency: movement.currency,
        type: movement.type,
        status: 'paid',
        movementId: movement.id,
        actionable: false,
        detail: recurrence ? frequencyLabel(recurrence.frequency) : 'Pago registrado',
      });
      continue;
    }
    if (movement.installmentPlanId) {
      const plan = plans.get(movement.installmentPlanId);
      const number = installmentNumberFromMovement(movement, movement.installmentPlanId);
      const occurrenceDate =
        plan && number ? installmentDueDate(plan, number - 1) : movement.date;
      if (occurrenceDate < start || occurrenceDate > end) continue;
      addEntry({
        key: `installment:${movement.installmentPlanId}:${number ?? occurrenceDate}`,
        kind: 'installment',
        entityId: movement.installmentPlanId,
        accountId: movement.accountId,
        accountName: accountName(movement.accountId),
        concept: movement.concept,
        category: movement.category,
        date: occurrenceDate,
        amountMinor: movement.amountMinor,
        currency: movement.currency,
        type: movement.type,
        status: 'paid',
        movementId: movement.id,
        actionable: false,
        detail:
          plan && number
            ? `Cuota ${number} de ${plan.installments}`
            : 'Pago registrado',
      });
    }
  }

  // Recurrencias activas: historial pendiente y proyección del mes.
  for (const recurrence of source.recurrences) {
    const account = accounts.get(recurrence.accountId);
    if (!account || account.archivedAt) continue;

    if (past) {
      if (recurrence.paused) continue;
      if (recurrence.nextDate < start || recurrence.nextDate > end) continue;
      if (recurrence.endDate && recurrence.nextDate > recurrence.endDate) continue;
      addEntry({
        key: `recurrence:${recurrence.id}:${recurrence.nextDate}`,
        kind: 'recurrence',
        entityId: recurrence.id,
        accountId: recurrence.accountId,
        accountName: account.name,
        concept: recurrence.concept,
        category: recurrence.category,
        date: recurrence.nextDate,
        amountMinor: recurrence.amountMinor,
        currency: recurrence.currency,
        type: recurrence.type,
        status: recurrence.nextDate < source.today ? 'overdue' : 'pending',
        actionable: true,
        detail: frequencyLabel(recurrence.frequency),
      });
      continue;
    }

    if (recurrence.paused || recurrence.nextDate > end) continue;
    if (recurrence.endDate && recurrence.nextDate > recurrence.endDate) continue;

    let cursor = recurrence.nextDate;
    let guard = 0;
    while (cursor < start && guard < MAX_PLANNER_OCCURRENCES) {
      cursor = addFrequency(cursor, recurrence.frequency);
      guard += 1;
    }
    while (cursor <= end && guard < MAX_PLANNER_OCCURRENCES) {
      if (recurrence.endDate && cursor > recurrence.endDate) break;
      const movement = findPlannerMovement(
        source.movements,
        'recurrence',
        recurrence.id,
        cursor,
        cursor,
      );
      addEntry({
        key: `recurrence:${recurrence.id}:${cursor}`,
        kind: 'recurrence',
        entityId: recurrence.id,
        accountId: recurrence.accountId,
        accountName: account.name,
        concept: recurrence.concept,
        category: recurrence.category,
        date: cursor,
        amountMinor: movement?.amountMinor ?? recurrence.amountMinor,
        currency: recurrence.currency,
        type: recurrence.type,
        status: movement ? 'paid' : cursor < source.today ? 'overdue' : 'pending',
        movementId: movement?.id,
        actionable: !movement && cursor === recurrence.nextDate,
        detail: frequencyLabel(recurrence.frequency),
      });
      cursor = addFrequency(cursor, recurrence.frequency);
      guard += 1;
    }
  }

  // Planes de cuotas: las cuotas pagadas se conservan en su mes y solo la
  // siguiente pendiente ofrece acción; en meses pasados no se inventan atrasos
  // que no sean esa siguiente cuota.
  for (const plan of source.plans) {
    const account = accounts.get(plan.accountId);
    if (!account || account.archivedAt) continue;

    const amounts = installmentAmounts(plan);
    for (let index = 0; index < plan.installments; index += 1) {
      const dueDate = installmentDueDate(plan, index);
      if (dueDate < start || dueDate > end) continue;
      const number = index + 1;
      const movement = findPlannerMovement(
        source.movements,
        'installment',
        plan.id,
        number,
        dueDate,
      );
      const paid = index < plan.paidInstallments || Boolean(movement);
      const nextPending = index === plan.paidInstallments;
      if (!paid && (plan.finishedAt || (past && !nextPending))) continue;
      addEntry({
        key: `installment:${plan.id}:${number}`,
        kind: 'installment',
        entityId: plan.id,
        accountId: plan.accountId,
        accountName: account.name,
        concept: plan.concept,
        category: 'Plazos',
        date: dueDate,
        amountMinor: movement?.amountMinor ?? amounts[index] ?? 0,
        currency: plan.currency,
        type: 'expense',
        status: paid ? 'paid' : dueDate < source.today ? 'overdue' : 'pending',
        movementId: movement?.id,
        actionable: !paid && !plan.finishedAt && nextPending,
        detail: `Cuota ${number} de ${plan.installments}`,
      });
    }
  }

  // Partidas previstas manuales: se conservan en su mes y cada una es accionable
  // hasta que tenga movimiento.
  for (const planned of source.plannedMovements) {
    const account = accounts.get(planned.accountId);
    if (!account) continue;
    if (planned.date < start || planned.date > end) continue;
    const movement = source.movements.find(
      (candidate) => candidate.id === plannedMovementMoveId(planned.id),
    );
    if (account.archivedAt && !movement) continue;
    const paid = Boolean(movement);
    addEntry({
      key: `planned:${planned.id}`,
      kind: 'planned',
      entityId: planned.id,
      accountId: planned.accountId,
      accountName: account.name,
      concept: planned.concept,
      category: planned.category,
      date: planned.date,
      amountMinor: movement?.amountMinor ?? planned.amountMinor,
      currency: planned.currency,
      type: planned.type,
      status: paid ? 'paid' : planned.date < source.today ? 'overdue' : 'pending',
      movementId: movement?.id,
      actionable: !paid && !account.archivedAt,
      detail: planned.note?.trim() ? planned.note.trim() : 'Partida prevista',
    });
  }

  return [...entries.values()].sort(
    (a, b) => a.date.localeCompare(b.date) || a.concept.localeCompare(b.concept),
  );
}

/**
 * Construye el plan de un mes. En meses pasados muestra el historial; en el
 * actual y los futuros proyecta ocurrencias y calcula el resumen de caja.
 */
export function buildPlannerMonth(
  source: PlannerSource & { month: string },
): PlannerMonth {
  const entries = buildMonthEntries(source);
  const { cash, series } = plannerCash(source, source.month);
  return {
    month: source.month,
    entries,
    totals: plannerTotals(entries),
    cash,
    cashSeries: series,
    past: source.month < monthOf(source.today),
  };
}

/**
 * Caja por divisa: parte del saldo de hoy y aplica los pendientes de cada mes
 * desde el actual hasta el elegido. Los pagos ya marcados no se restan porque
 * ya están en el saldo.
 */
function plannerCash(
  source: PlannerSource,
  month: string,
): { cash: PlannerCash[]; series: PlannerCashSeries[] } {
  const current = monthOf(source.today);
  if (month < current) return { cash: [], series: [] };

  const balances = new Map<string, number>();
  for (const value of aggregateBalances(source.accounts, source.movements, source.today)) {
    balances.set(value.currency, value.minor);
  }

  const currentStart = monthStart(current);
  const received = new Map<string, number>();
  const includedAccounts = new Set(
    source.accounts
      .filter((account) => !account.archivedAt && account.includeInTotal)
      .map((account) => account.id),
  );
  const start = monthStart(month);
  const end = monthEnd(month);
  for (const movement of source.movements) {
    if (movement.type !== 'income') continue;
    if (!includedAccounts.has(movement.accountId)) continue;
    if (movement.date < start || movement.date > end) continue;
    received.set(movement.currency, (received.get(movement.currency) ?? 0) + movement.amountMinor);
  }

  const carryExpenses = new Map<string, number>();
  const carryIncomes = new Map<string, number>();
  const carry = (target: Map<string, number>, currency: string, amountMinor: number) => {
    target.set(currency, (target.get(currency) ?? 0) + amountMinor);
  };

  // La siguiente ocurrencia de una recurrencia o cuota y las partidas sin
  // marcar con fecha anterior al mes actual siguen pendientes y cuentan ya.
  const activeAccounts = new Set(
    source.accounts.filter((account) => !account.archivedAt).map((account) => account.id),
  );
  for (const recurrence of source.recurrences) {
    if (recurrence.paused || !activeAccounts.has(recurrence.accountId)) continue;
    if (recurrence.nextDate >= currentStart) continue;
    carry(
      recurrence.type === 'income' ? carryIncomes : carryExpenses,
      recurrence.currency,
      recurrence.amountMinor,
    );
  }
  for (const plan of source.plans) {
    if (plan.finishedAt || !activeAccounts.has(plan.accountId)) continue;
    if (plan.paidInstallments >= plan.installments) continue;
    const dueDate = installmentDueDate(plan, plan.paidInstallments);
    if (dueDate >= currentStart) continue;
    carry(carryExpenses, plan.currency, installmentAmounts(plan)[plan.paidInstallments] ?? 0);
  }
  for (const planned of source.plannedMovements) {
    if (!activeAccounts.has(planned.accountId) || planned.date >= currentStart) continue;
    const settled = source.movements.some(
      (movement) => movement.id === plannedMovementMoveId(planned.id),
    );
    if (settled) continue;
    carry(
      planned.type === 'income' ? carryIncomes : carryExpenses,
      planned.currency,
      planned.amountMinor,
    );
  }

  let previous = new Map(balances);
  const expenses = new Map<string, number>();
  const incomes = new Map<string, number>();
  let cursor = current;
  let guard = 0;
  let monthEntries: PlannerEntry[] = [];
  while (cursor <= month && guard < 24) {
    if (cursor === month) previous = new Map(balances);
    if (cursor === current) {
      for (const [currency, amount] of carryExpenses) {
        if (cursor === month) expenses.set(currency, (expenses.get(currency) ?? 0) + amount);
        balances.set(currency, (balances.get(currency) ?? 0) - amount);
      }
      for (const [currency, amount] of carryIncomes) {
        if (cursor === month) incomes.set(currency, (incomes.get(currency) ?? 0) + amount);
        balances.set(currency, (balances.get(currency) ?? 0) + amount);
      }
    }
    const entries = buildMonthEntries({ ...source, month: cursor });
    if (cursor === month) monthEntries = entries;
    for (const entry of entries) {
      if (entry.status === 'paid') continue;
      if (cursor === month) {
        const target = entry.type === 'income' ? incomes : expenses;
        target.set(entry.currency, (target.get(entry.currency) ?? 0) + entry.amountMinor);
      }
      const delta = entry.type === 'income' ? entry.amountMinor : -entry.amountMinor;
      balances.set(entry.currency, (balances.get(entry.currency) ?? 0) + delta);
    }
    cursor = addMonthsToMonth(cursor, 1);
    guard += 1;
  }

  const currencies = new Set<string>([
    ...previous.keys(),
    ...balances.keys(),
    ...expenses.keys(),
    ...incomes.keys(),
    ...received.keys(),
  ]);
  const cash = [...currencies]
    .sort()
    .map((currency) => {
      const previousBalanceMinor = previous.get(currency) ?? 0;
      const pendingExpensesMinor = expenses.get(currency) ?? 0;
      const pendingIncomesMinor = incomes.get(currency) ?? 0;
      const balanceAfterMinor = balances.get(currency) ?? previousBalanceMinor;
      return {
        currency,
        previousBalanceMinor,
        pendingExpensesMinor,
        pendingIncomesMinor,
        incomeReceivedMinor: received.get(currency) ?? 0,
        balanceAfterMinor,
        shortfallMinor: Math.max(0, -balanceAfterMinor),
      };
    });

  const series = plannerCashSeries({
    source,
    month,
    current,
    previous,
    carryExpenses,
    carryIncomes,
    monthEntries,
    currencies: [...currencies].sort(),
  });
  return { cash, series };
}

/**
 * Serie diaria del mes elegido a partir del saldo efectivo de cada divisa.
 * En el mes actual empieza hoy y mueve los vencidos a hoy; en meses futuros
 * empieza el día 1 con el saldo que arrastra lo pendiente de los anteriores.
 */
function plannerCashSeries({
  source,
  month,
  current,
  previous,
  carryExpenses,
  carryIncomes,
  monthEntries,
  currencies,
}: {
  source: PlannerSource;
  month: string;
  current: string;
  previous: Map<string, number>;
  carryExpenses: Map<string, number>;
  carryIncomes: Map<string, number>;
  monthEntries: PlannerEntry[];
  currencies: string[];
}): PlannerCashSeries[] {
  const end = monthEnd(month);
  const seriesStart = month === current ? source.today : monthStart(month);

  const deltas = new Map<string, Map<string, { inflows: number; outflows: number }>>();
  const addDelta = (entry: PlannerEntry, date: string) => {
    const byDate = deltas.get(entry.currency) ?? new Map();
    deltas.set(entry.currency, byDate);
    const day = byDate.get(date) ?? { inflows: 0, outflows: 0 };
    byDate.set(date, day);
    if (entry.type === 'income') day.inflows += entry.amountMinor;
    else day.outflows += entry.amountMinor;
  };
  for (const entry of monthEntries) {
    if (entry.status === 'paid') continue;
    // Un vencido no reescribe el pasado: se aplica hoy, cuando se puede actuar.
    const date = month === current && entry.date < source.today ? source.today : entry.date;
    addDelta(entry, date);
  }

  return currencies.map((currency) => {
    const opening =
      (previous.get(currency) ?? 0) +
      (month === current
        ? (carryIncomes.get(currency) ?? 0) - (carryExpenses.get(currency) ?? 0)
        : 0);
    const days: PlannerCashDay[] = [];
    let balance = opening;
    let minimum: PlannerCashSeries['minimum'] = null;
    for (
      let date = seriesStart;
      date <= end;
      date = format(addDays(parseISO(date), 1), 'yyyy-MM-dd')
    ) {
      const delta = deltas.get(currency)?.get(date);
      const inflowsMinor = delta?.inflows ?? 0;
      const outflowsMinor = delta?.outflows ?? 0;
      balance += inflowsMinor - outflowsMinor;
      days.push({
        date,
        inflowsMinor,
        outflowsMinor,
        balanceMinor: balance,
        negative: balance < 0,
      });
      if (!minimum || balance < minimum.balanceMinor) {
        minimum = { date, balanceMinor: balance };
      }
    }
    return { currency, openingBalanceMinor: opening, days, minimum };
  });
}

/** Totales de gastos, ingresos y neto por divisa, sin convertir entre divisas. */
export function plannerTotals(entries: PlannerEntry[]): PlannerCurrencyTotals[] {
  const totals = new Map<string, PlannerCurrencyTotals>();
  for (const entry of entries) {
    const current =
      totals.get(entry.currency) ??
      { currency: entry.currency, expensesMinor: 0, incomesMinor: 0, netMinor: 0 };
    if (entry.type === 'income') {
      current.incomesMinor += entry.amountMinor;
    } else {
      current.expensesMinor += entry.amountMinor;
    }
    current.netMinor = current.incomesMinor - current.expensesMinor;
    totals.set(entry.currency, current);
  }
  return [...totals.values()];
}
