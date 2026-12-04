import { addMonths, format, parseISO } from 'date-fns';
import {
  addFrequency,
  installmentAmounts,
  installmentDueDate,
  type InstallmentPlan,
  type Movement,
  type Recurrence,
} from '@akari/domain';
import type { PaymentCalendarEntry } from '../components/payment-calendar';

const FUTURE_MONTHS = 24;
const MAX_OCCURRENCES = 400;

/** Índice de movimientos por recurrencia para no recorrer la lista completa. */
export function groupMovementsByRecurrence(movements: Movement[]): Map<string, Movement[]> {
  const groups = new Map<string, Movement[]>();
  for (const movement of movements) {
    if (!movement.recurrenceId) continue;
    const group = groups.get(movement.recurrenceId);
    if (group) group.push(movement);
    else groups.set(movement.recurrenceId, [movement]);
  }
  return groups;
}

/** Pagos de una recurrencia: sus movimientos registrados y las próximas ocurrencias. */
export function recurrencePaymentEntries(
  recurrence: Recurrence,
  movements: Movement[],
  today: string,
): PaymentCalendarEntry[] {
  const paid: PaymentCalendarEntry[] = movements
    .filter((movement) => movement.recurrenceId === recurrence.id)
    .map((movement) => ({
      id: `movement-${movement.id}`,
      date: movement.date,
      label: movement.concept,
      concept: movement.concept,
      amountMinor: movement.amountMinor,
      currency: movement.currency,
      status: 'paid',
      income: movement.type === 'income',
    }));

  if (recurrence.paused) return paid;

  const horizon = format(addMonths(parseISO(today), FUTURE_MONTHS), 'yyyy-MM-dd');
  const future: PaymentCalendarEntry[] = [];
  let cursor = recurrence.nextDate;
  for (let index = 0; index < MAX_OCCURRENCES && cursor <= horizon; index += 1) {
    if (recurrence.endDate && cursor > recurrence.endDate) break;
    future.push({
      id: `occurrence-${recurrence.id}-${cursor}`,
      date: cursor,
      label: 'Pago programado',
      concept: recurrence.concept,
      amountMinor: recurrence.amountMinor,
      currency: recurrence.currency,
      status: cursor < today ? 'overdue' : 'pending',
      income: recurrence.type === 'income',
    });
    cursor = addFrequency(cursor, recurrence.frequency);
  }
  return [...paid, ...future];
}

/** Cuotas de un plan. Con `includeUnpaid: false` solo devuelve las ya pagadas. */
export function planPaymentEntries(
  plan: InstallmentPlan,
  today: string,
  { includeUnpaid = true }: { includeUnpaid?: boolean } = {},
): PaymentCalendarEntry[] {
  return installmentAmounts(plan).flatMap((amount, index) => {
    const dueDate = installmentDueDate(plan, index);
    const paid = index < plan.paidInstallments;
    if (!paid && !includeUnpaid) return [];
    return [
      {
        id: `${plan.id}-installment-${index + 1}`,
        date: dueDate,
        label: `Cuota ${index + 1}`,
        concept: `${plan.concept} · Cuota ${index + 1}`,
        amountMinor: amount,
        currency: plan.currency,
        status: paid ? 'paid' : dueDate < today ? 'overdue' : 'pending',
      } satisfies PaymentCalendarEntry,
    ];
  });
}
