import {
  decimalString,
  money,
  parseAmountToMinor,
  type Account,
  type Frequency,
  type MovementType,
  type Recurrence,
} from '@akari/domain';

export type RecurrenceFormValues = {
  accountId: string;
  type: MovementType;
  amount: string;
  concept: string;
  category: string;
  frequency: Frequency;
  nextDate: string;
  endDate: string;
};

export function recurrenceFixedAccount({
  accounts,
  account,
  recurrence,
}: {
  accounts: Account[];
  account?: Account;
  recurrence?: Recurrence;
}): Account | undefined {
  if (!recurrence) return account;
  return accounts.find((candidate) => candidate.id === recurrence.accountId) ?? account;
}

export function selectRecurrenceAccount({
  accounts,
  account,
  recurrence,
  accountId,
}: {
  accounts: Account[];
  account?: Account;
  recurrence?: Recurrence;
  accountId: string;
}): Account | undefined {
  return (
    recurrenceFixedAccount({ accounts, account, recurrence }) ??
    accounts.find((candidate) => candidate.id === accountId)
  );
}

export function initialRecurrenceFormValues({
  accounts,
  account,
  recurrence,
  today,
}: {
  accounts: Account[];
  account?: Account;
  recurrence?: Recurrence;
  today: string;
}): RecurrenceFormValues {
  return {
    accountId: recurrence?.accountId ?? account?.id ?? accounts[0]?.id ?? '',
    type: recurrence?.type ?? 'expense',
    amount: recurrence
      ? decimalString(money(recurrence.amountMinor, recurrence.currency)).replace('.', ',')
      : '',
    concept: recurrence?.concept ?? '',
    category: recurrence?.category ?? 'Suscripciones',
    frequency: recurrence?.frequency ?? 'monthly',
    nextDate: recurrence?.nextDate ?? today,
    endDate: recurrence?.endDate ?? '',
  };
}

export function validateRecurrenceForm({
  values,
  account,
}: {
  values: RecurrenceFormValues;
  account: Account | undefined;
}): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!account) errors.accountId = 'Selecciona una cuenta';
  const amountMinor = parseAmountToMinor(values.amount, account?.currency ?? 'EUR');
  if (amountMinor === null || amountMinor <= 0) {
    errors.amount = 'El importe debe ser mayor que cero';
  }
  if (!values.concept.trim()) errors.concept = 'El concepto es obligatorio';
  if (!values.nextDate) errors.nextDate = 'La próxima fecha es obligatoria';
  if (values.endDate && values.nextDate && values.endDate < values.nextDate) {
    errors.endDate = 'La fecha de fin no puede ser anterior a la próxima fecha';
  }
  return errors;
}

export function recurrencePayload({
  values,
  account,
}: {
  values: RecurrenceFormValues;
  account: Account | undefined;
}) {
  return {
    accountId: account?.id,
    type: values.type,
    amountMinor: parseAmountToMinor(values.amount, account?.currency ?? 'EUR') ?? 0,
    concept: values.concept,
    category: values.category,
    frequency: values.frequency,
    nextDate: values.nextDate,
    endDate: values.endDate || null,
  };
}
