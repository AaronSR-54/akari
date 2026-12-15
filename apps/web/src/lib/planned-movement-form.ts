import {
  decimalString,
  money,
  parseAmountToMinor,
  type Account,
  type MovementType,
  type PlannedMovement,
} from '@akari/domain';

export type PlannedMovementFormValues = {
  accountId: string;
  type: MovementType;
  amount: string;
  concept: string;
  category: string;
  date: string;
  note: string;
};

export function initialPlannedMovementFormValues({
  accounts,
  planned,
  defaultDate,
  today,
}: {
  accounts: Account[];
  planned?: PlannedMovement;
  defaultDate?: string;
  today: string;
}): PlannedMovementFormValues {
  return {
    accountId: planned?.accountId ?? accounts[0]?.id ?? '',
    type: planned?.type ?? 'expense',
    amount: planned
      ? decimalString(money(planned.amountMinor, planned.currency)).replace('.', ',')
      : '',
    concept: planned?.concept ?? '',
    category: planned?.category ?? 'Ocio',
    date: planned?.date ?? defaultDate ?? today,
    note: planned?.note ?? '',
  };
}

export function selectPlannedMovementAccount(
  accounts: Account[],
  accountId: string,
): Account | undefined {
  return accounts.find((candidate) => candidate.id === accountId);
}

export function validatePlannedMovementForm({
  values,
  account,
}: {
  values: PlannedMovementFormValues;
  account: Account | undefined;
}): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!account) errors.accountId = 'Selecciona una cuenta';
  const amountMinor = parseAmountToMinor(values.amount, account?.currency ?? 'EUR');
  if (amountMinor === null || amountMinor <= 0) {
    errors.amount = 'El importe debe ser mayor que cero';
  }
  if (!values.concept.trim()) errors.concept = 'El concepto es obligatorio';
  if (!values.date) errors.date = 'La fecha es obligatoria';
  return errors;
}

export function plannedMovementPayload({
  values,
  account,
}: {
  values: PlannedMovementFormValues;
  account: Account | undefined;
}) {
  return {
    accountId: account!.id,
    type: values.type,
    amountMinor: parseAmountToMinor(values.amount, account?.currency ?? 'EUR') ?? 0,
    date: values.date,
    concept: values.concept,
    category: values.category,
    note: values.note.trim() || undefined,
  };
}
