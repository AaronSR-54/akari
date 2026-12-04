import type { Movement, Recurrence } from '@akari/domain';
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
