import {
  convertMinor,
  parseAmountToMinor,
  splitByFixed,
  splitByIncome,
  splitByPercentage,
  splitEqual,
  type Account,
  type Group,
  type GroupExpense,
  type GroupExpenseInput,
  type GroupShare,
  type SplitMode,
} from '@akari/domain';
import { currencyOptions } from './options';

const amountFormatter = new Intl.NumberFormat('es-ES', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  useGrouping: 'always',
} as unknown as Intl.NumberFormatOptions);

export function formatAmountInput(minor: number): string {
  return amountFormatter.format(minor / 100);
}

export type GroupExpenseFormValues = {
  concept: string;
  amount: string;
  currency: string;
  rate: string;
  payerMemberId: string;
  accountId: string;
  date: string;
  mode: SplitMode;
  selected: Record<string, boolean>;
  percentages: Record<string, string>;
  fixed: Record<string, string>;
};

export type GroupExpensePreview = {
  shares: GroupShare[];
  error: string | null;
  groupTotal: number;
  amountMinor: number;
  memberIds: string[];
  perShare: number | undefined;
  equalShare: boolean;
};

export type GroupExpenseValidation = {
  error: string | null;
  canSubmit: boolean;
};

export function initialGroupExpenseFormValues({
  group,
  expense,
  today,
}: {
  group: Group;
  expense?: GroupExpense;
  today: string;
}): GroupExpenseFormValues {
  const initialCurrency = expense?.originalCurrency ?? group.currency;
  const initialAmountMinor = expense
    ? expense.originalCurrency
      ? (expense.originalAmountMinor ?? 0)
      : expense.amountMinor
    : 0;

  return {
    concept: expense?.concept ?? '',
    amount: expense ? formatAmountInput(initialAmountMinor) : '',
    currency: initialCurrency,
    rate: expense?.exchangeRate ? String(expense.exchangeRate) : '',
    payerMemberId: expense?.payerMemberId ?? group.members[0]?.id ?? '',
    accountId: expense?.accountId ?? '',
    date: expense?.date ?? today,
    mode: expense?.splitMode ?? 'equal',
    selected: Object.fromEntries(
      group.members.map((member) => [
        member.id,
        expense ? expense.shares.some((share) => share.memberId === member.id) : true,
      ]),
    ),
    percentages: Object.fromEntries(
      (expense?.shares ?? []).map((share) => [
        share.memberId,
        expense && expense.amountMinor > 0
          ? String(((share.amountMinor / expense.amountMinor) * 100).toFixed(2))
          : '',
      ]),
    ),
    fixed: Object.fromEntries(
      (expense?.shares ?? []).map((share) => [
        share.memberId,
        formatAmountInput(share.amountMinor),
      ]),
    ),
  };
}

export function selectedGroupMemberIds(values: GroupExpenseFormValues, group: Group): string[] {
  return group.members
    .filter((member) => values.selected[member.id])
    .map((member) => member.id);
}

export function groupExpenseAmountMinor(values: GroupExpenseFormValues): number {
  return parseAmountToMinor(values.amount, values.currency) ?? 0;
}

function groupExpenseGroupTotal(
  values: GroupExpenseFormValues,
  group: Group,
  amountMinor: number,
): number {
  if (amountMinor <= 0) return 0;
  if (values.currency === group.currency) return amountMinor;
  const rate = Number(values.rate.replace(',', '.'));
  if (!Number.isFinite(rate) || rate <= 0) return 0;
  return convertMinor(amountMinor, rate);
}

export function previewGroupExpense({
  group,
  values,
  memberIncomes,
}: {
  group: Group;
  values: GroupExpenseFormValues;
  memberIncomes: Record<string, number>;
}): GroupExpensePreview {
  const memberIds = selectedGroupMemberIds(values, group);
  const amountMinor = groupExpenseAmountMinor(values);
  const groupTotal = groupExpenseGroupTotal(values, group, amountMinor);
  const empty: GroupExpensePreview = {
    shares: [],
    error: null,
    groupTotal,
    amountMinor,
    memberIds,
    perShare: undefined,
    equalShare: false,
  };

  if (groupTotal <= 0 || memberIds.length === 0) return empty;

  try {
    let shares: GroupShare[];
    if (values.mode === 'equal') {
      shares = splitEqual(groupTotal, memberIds);
    } else if (values.mode === 'percentage') {
      shares = splitByPercentage(
        groupTotal,
        memberIds.map((memberId) => ({
          memberId,
          percentage: Number(
            (values.percentages[memberId] ?? String(100 / memberIds.length)).replace(',', '.'),
          ),
        })),
      );
    } else if (values.mode === 'income') {
      shares = splitByIncome(
        groupTotal,
        memberIds.map((memberId) => ({
          memberId,
          incomeMinor: memberIncomes[memberId] ?? 0,
        })),
      );
    } else {
      shares = splitByFixed(
        groupTotal,
        memberIds.map((memberId) => ({
          memberId,
          amountMinor:
            parseAmountToMinor(
              values.fixed[memberId] ?? (groupTotal / 100 / memberIds.length).toFixed(2),
              group.currency,
            ) ?? 0,
        })),
      );
    }

    const perShare = shares[0]?.amountMinor;
    return {
      shares,
      error: null,
      groupTotal,
      amountMinor,
      memberIds,
      perShare,
      equalShare: shares.length > 0 && shares.every((share) => share.amountMinor === perShare),
    };
  } catch (error) {
    return {
      ...empty,
      error: error instanceof Error ? error.message : 'Revisa el reparto',
    };
  }
}

export function validateGroupExpenseForm({
  group,
  values,
  preview,
}: {
  group: Group;
  values: GroupExpenseFormValues;
  preview: GroupExpensePreview;
}): GroupExpenseValidation {
  if (!values.concept.trim()) {
    return { error: 'El concepto es obligatorio', canSubmit: false };
  }
  if (preview.amountMinor <= 0) {
    return { error: 'Introduce un importe válido', canSubmit: false };
  }
  if (values.currency !== group.currency) {
    const rate = Number(values.rate.replace(',', '.'));
    if (!values.rate || !Number.isFinite(rate) || rate <= 0) {
      return { error: 'Indica el tipo de cambio aplicado', canSubmit: false };
    }
  }
  if (preview.memberIds.length === 0) {
    return { error: 'Selecciona al menos un participante', canSubmit: false };
  }
  if (preview.error) {
    return { error: null, canSubmit: false };
  }
  return { error: null, canSubmit: true };
}

export function groupExpensePayload({
  group,
  values,
  preview,
}: {
  group: Group;
  values: GroupExpenseFormValues;
  preview: GroupExpensePreview;
}): GroupExpenseInput {
  const converted = values.currency !== group.currency;
  return {
    groupId: group.id,
    payerMemberId: values.payerMemberId,
    amountMinor: preview.groupTotal,
    originalAmountMinor: converted ? preview.amountMinor : undefined,
    originalCurrency: converted ? values.currency : undefined,
    exchangeRate: converted ? Number(values.rate.replace(',', '.')) : null,
    accountId: values.accountId || null,
    splitMode: values.mode,
    shares: preview.shares,
    date: values.date,
    concept: values.concept,
  };
}

export function groupExpenseCurrencyChoices(group: Group) {
  return Array.from(new Set([group.currency, 'EUR', 'USD', 'GBP'])).map((code) => ({
    value: code,
    label: currencyOptions.find((option) => option.value === code)?.label ?? code,
  }));
}

export function groupExpensePayerName(group: Group, payerMemberId: string): string | undefined {
  return group.members.find((member) => member.id === payerMemberId)?.name;
}

export function groupExpenseDestinationName(
  accounts: Account[],
  accountId: string,
  fallback: string,
): string {
  return accounts.find((account) => account.id === accountId)?.name ?? fallback;
}

export function resetGroupExpenseAfterSave(): Partial<GroupExpenseFormValues> {
  return { concept: '', amount: '', rate: '', fixed: {}, percentages: {} };
}
