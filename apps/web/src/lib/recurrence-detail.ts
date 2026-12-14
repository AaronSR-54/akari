import { format, parseISO, subMonths } from 'date-fns';
import {
  addFrequency,
  installmentAmounts,
  installmentDueDate,
  type InstallmentPlan,
  type Movement,
  type Recurrence,
} from '@akari/domain';
import { recurrencePaymentEntries } from './payment-entries';

export function buildRecurrenceDetailView({
  recurrence,
  movements,
  today,
}: {
  recurrence: Recurrence;
  movements: Movement[];
  today: string;
}) {
  const registered = movements.filter(
    (movement) =>
      movement.recurrenceId === recurrence.id && movement.type === recurrence.type,
  );
  const registeredTotal = registered.reduce((sum, movement) => sum + movement.amountMinor, 0);
  const paidWord = recurrence.type === 'income' ? 'Cobrado' : 'Pagado';
  const entries = recurrencePaymentEntries(recurrence, movements, today);

  return { registered, registeredTotal, paidWord, entries };
}

/** Pago programado de otra recurrencia o de un plan para una fecha concreta. */
export type OtherPaymentEntry = {
  id: string;
  concept: string;
  date: string;
  amountMinor: number;
  currency: string;
  href: string;
  kind: 'recurrence' | 'installment';
  type: Movement['type'];
};

/** Si una recurrencia tiene una ocurrencia en la fecha indicada. */
function recurrenceOccursOn(recurrence: Recurrence, date: string): boolean {
  if (recurrence.paused) return false;
  if (date < recurrence.nextDate) return false;
  if (recurrence.endDate && date > recurrence.endDate) return false;

  let cursor = recurrence.nextDate;
  for (let index = 0; index < 400; index += 1) {
    if (cursor === date) return true;
    if (cursor > date) return false;
    const next = addFrequency(cursor, recurrence.frequency);
    if (next === cursor) return false;
    cursor = next;
  }
  return false;
}

/**
 * Otros pagos de la misma cuenta y divisa para la próxima fecha de una
 * recurrencia. Solo suma gastos; el pago actual se muestra aparte.
 */
export function buildOtherPaymentsOnDate({
  current,
  recurrences,
  plans,
  date,
}: {
  current: Recurrence;
  recurrences: Recurrence[];
  plans: InstallmentPlan[];
  date: string;
}): { entries: OtherPaymentEntry[]; totalMinor: number } {
  const seen = new Set<string>();
  const entries: OtherPaymentEntry[] = [];

  const add = (entry: OtherPaymentEntry) => {
    if (seen.has(entry.id)) return;
    seen.add(entry.id);
    entries.push(entry);
  };

  for (const recurrence of recurrences) {
    if (recurrence.id === current.id) continue;
    if (recurrence.accountId !== current.accountId) continue;
    if (recurrence.currency !== current.currency) continue;
    if (recurrence.type !== 'expense') continue;
    if (!recurrenceOccursOn(recurrence, date)) continue;

    add({
      id: `recurrence-${recurrence.id}`,
      concept: recurrence.concept,
      date,
      amountMinor: recurrence.amountMinor,
      currency: recurrence.currency,
      href: `/recurrentes/${recurrence.id}`,
      kind: 'recurrence',
      type: recurrence.type,
    });
  }

  for (const plan of plans) {
    if (plan.accountId !== current.accountId) continue;
    if (plan.currency !== current.currency) continue;
    if (plan.finishedAt) continue;
    if (plan.paidInstallments >= plan.installments) continue;

    installmentAmounts(plan).forEach((amount, index) => {
      if (index < plan.paidInstallments) return;
      if (installmentDueDate(plan, index) !== date) return;

      add({
        id: `plan-${plan.id}-${index + 1}`,
        concept: `${plan.concept} · Cuota ${index + 1}`,
        date,
        amountMinor: amount,
        currency: plan.currency,
        href: `/cuotas/${plan.id}`,
        kind: 'installment',
        type: 'expense',
      });
    });
  }

  entries.sort((a, b) => a.concept.localeCompare(b.concept, 'es'));
  const totalMinor = entries.reduce((sum, entry) => sum + entry.amountMinor, 0);
  return { entries, totalMinor };
}

/** Ingresos del mes en una divisa, para el contexto de una recurrencia de ingreso. */
export function buildIncomeMonthTotals({
  movements,
  accountId,
  currency,
  today,
}: {
  movements: Movement[];
  accountId: string;
  currency: string;
  today: string;
}) {
  const monthKey = today.slice(0, 7);
  return movements
    .filter(
      (movement) =>
        movement.accountId === accountId &&
        movement.type === 'income' &&
        movement.currency === currency &&
        movement.date.slice(0, 7) === monthKey,
    )
    .reduce((sum, movement) => sum + movement.amountMinor, 0);
}

/** Gasto de una categoría en el mes en curso y en el anterior. */
export function buildCategoryMonthSpend({
  movements,
  category,
  currency,
  today,
}: {
  movements: Movement[];
  category: string;
  currency: string;
  today: string;
}) {
  const monthKey = today.slice(0, 7);
  const previousKey = format(subMonths(parseISO(today), 1), 'yyyy-MM');

  const expenses = movements.filter(
    (movement) => movement.type === 'expense' && movement.currency === currency,
  );
  const currentExpenses = expenses.filter((movement) => movement.date.slice(0, 7) === monthKey);
  const currentMinor = currentExpenses
    .filter((movement) => movement.category === category)
    .reduce((sum, movement) => sum + movement.amountMinor, 0);
  const monthExpenseMinor = currentExpenses.reduce(
    (sum, movement) => sum + movement.amountMinor,
    0,
  );
  const previousExpenses = expenses.filter(
    (movement) =>
      movement.category === category && movement.date.slice(0, 7) === previousKey,
  );

  return {
    currentMinor,
    monthExpenseMinor,
    percent:
      monthExpenseMinor > 0 ? Math.round((currentMinor / monthExpenseMinor) * 100) : null,
    previousMinor: previousExpenses.reduce((sum, movement) => sum + movement.amountMinor, 0),
    hasPrevious: previousExpenses.length > 0,
    previousKey,
  };
}
