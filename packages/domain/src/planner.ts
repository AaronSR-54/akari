import { addMonths, endOfMonth, format, parseISO } from 'date-fns';
import { addFrequency, installmentAmounts, installmentDueDate } from './recurrence.js';
import { frequencyLabel, paymentMovementId } from './services.js';
import type {
  Account,
  InstallmentPlan,
  Movement,
  MovementType,
  Recurrence,
} from './types.js';

export type PlannerEntryStatus = 'paid' | 'pending' | 'overdue';
export type PlannerEntryKind = 'recurrence' | 'installment';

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

export type PlannerMonth = {
  /** Mes en formato `YYYY-MM`. */
  month: string;
  entries: PlannerEntry[];
  totals: PlannerCurrencyTotals[];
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
  kind: PlannerEntryKind,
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

/**
 * Construye el contenido de un mes del planificador. En meses pasados muestra
 * los movimientos vinculados y, si cae ahí, la siguiente ocurrencia pendiente.
 * En el mes actual y los futuros proyecta las ocurrencias desde la próxima
 * fecha de cada entidad y marca cuáles ya tienen movimiento.
 */
export function buildPlannerMonth(
  source: PlannerSource & { month: string },
): PlannerMonth {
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

  const ordered = [...entries.values()].sort(
    (a, b) => a.date.localeCompare(b.date) || a.concept.localeCompare(b.concept),
  );
  return { month: source.month, entries: ordered, totals: plannerTotals(ordered), past };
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
