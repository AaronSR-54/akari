import {
  decimalString,
  money,
  parseAmountToMinor,
  type Account,
  type Category,
  type Frequency,
  type Movement,
  type MovementType,
} from '@akari/domain';
import { movementCategoryOptions } from './options';

export type MovementFormValues = {
  type: MovementType;
  accountId: string;
  memberId: string | null;
  amount: string;
  date: string;
  concept: string;
  category: string;
  note: string;
  repeat: boolean;
  frequency: Frequency;
};

export type MovementCategoryChoice = {
  value: string;
  label: string;
  color?: string;
};

export function defaultMovementMember(
  account: Account | undefined,
  currentUserName: string,
): string | null {
  const members = account?.members ?? [];
  return (
    members.find((member) => member.name === currentUserName)?.id ?? members[0]?.id ?? null
  );
}

export function initialMovementFormValues({
  accounts,
  movement,
  defaultAccountId,
  defaultType = 'expense',
  today,
  currentUserName,
}: {
  accounts: Account[];
  movement?: Movement;
  defaultAccountId?: string;
  defaultType?: MovementType;
  today: string;
  currentUserName: string;
}): MovementFormValues {
  const accountId = movement?.accountId ?? defaultAccountId ?? accounts[0]?.id ?? '';
  return {
    type: movement?.type ?? defaultType,
    accountId,
    memberId:
      movement?.memberId ??
      defaultMovementMember(
        accounts.find((account) => account.id === accountId),
        currentUserName,
      ),
    amount: movement
      ? decimalString(money(movement.amountMinor, movement.currency)).replace('.', ',')
      : '',
    date: movement?.date ?? today,
    concept: movement?.concept ?? '',
    category: movement?.category ?? 'Alimentación',
    note: movement?.note ?? '',
    repeat: false,
    frequency: 'monthly',
  };
}

export function selectMovementAccount(
  accounts: Account[],
  accountId: string,
): Account | undefined {
  return accounts.find((account) => account.id === accountId);
}

export function movementMemberForAccount({
  accounts,
  movement,
  accountId,
  currentUserName,
}: {
  accounts: Account[];
  movement?: Movement;
  accountId: string;
  currentUserName: string;
}): string | null {
  if (movement?.accountId === accountId) return movement.memberId ?? null;
  return defaultMovementMember(
    accounts.find((account) => account.id === accountId),
    currentUserName,
  );
}

export function validateMovementForm({
  values,
  members,
  currency,
}: {
  values: MovementFormValues;
  members: Account['members'];
  currency: string;
}): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!values.accountId) errors.accountId = 'Selecciona una cuenta';
  if ((members?.length ?? 0) > 0 && !values.memberId) {
    errors.memberId = 'Selecciona un miembro';
  }
  if (!values.concept.trim()) errors.concept = 'El concepto es obligatorio';
  const minor = parseAmountToMinor(values.amount, currency);
  if (minor === null) errors.amount = 'Introduce un importe válido';
  else if (minor <= 0) errors.amount = 'El importe debe ser mayor que cero';
  return errors;
}

export function movementPayload({
  values,
  members,
  currency,
}: {
  values: MovementFormValues;
  members: Account['members'];
  currency: string;
}) {
  return {
    accountId: values.accountId,
    type: values.type,
    amountMinor: parseAmountToMinor(values.amount, currency) ?? 0,
    date: values.date,
    concept: values.concept,
    category: values.category,
    note: values.note,
    memberId: (members?.length ?? 0) > 0 ? values.memberId : null,
  };
}

export function movementCategoryChoices({
  catalog,
  currentCategory,
}: {
  catalog: Category[] | undefined;
  currentCategory: string;
}): MovementCategoryChoice[] {
  const base: MovementCategoryChoice[] =
    catalog && catalog.length > 0
      ? catalog.map((category) => ({
          value: category.name,
          label: category.name,
          color: category.color,
        }))
      : movementCategoryOptions.map((option) => ({ value: option.value, label: option.label }));

  return base.some((option) => option.value === currentCategory)
    ? base
    : [...base, { value: currentCategory, label: currentCategory }];
}
