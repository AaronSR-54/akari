import {
  decimalString,
  money,
  parseAmountToMinor,
  type Account,
  type AccountType,
  type BankId,
} from '@akari/domain';

export type AccountFormValues = {
  name: string;
  type: AccountType;
  bankId: BankId;
  currency: string;
  balance: string;
  tae: string;
  includeInTotal: boolean;
};

export function initialAccountFormValues({
  account,
  defaultCurrency,
  primaryCurrency,
}: {
  account?: Account;
  defaultCurrency?: string;
  primaryCurrency?: string;
}): AccountFormValues {
  return {
    name: account?.name ?? '',
    type: account?.type ?? 'personal',
    bankId: account?.bankId ?? 'other',
    currency: account?.currency ?? defaultCurrency ?? primaryCurrency ?? 'EUR',
    balance: account
      ? decimalString(money(account.initialBalanceMinor, account.currency)).replace('.', ',')
      : '',
    tae: account?.taeBps ? String(account.taeBps / 100) : '',
    includeInTotal: account?.includeInTotal ?? true,
  };
}

export function parseTaeBps(tae: string): number | null {
  return tae.trim() ? Math.round(Number(tae.replace(',', '.')) * 100) : null;
}

export function validateAccountForm(values: AccountFormValues): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!values.name.trim()) errors.name = 'El nombre es obligatorio';
  const minor = parseAmountToMinor(values.balance, values.currency);
  if (minor === null) errors.balance = 'El saldo inicial es obligatorio';
  else if (minor <= 0) errors.balance = 'El saldo inicial debe ser mayor que cero';
  const taeBps = parseTaeBps(values.tae);
  if (taeBps !== null && (!Number.isFinite(taeBps) || taeBps < 0 || taeBps > 10000)) {
    errors.tae = 'La TAE debe estar entre 0 y 100 %';
  }
  return errors;
}

export function accountPayload(values: AccountFormValues) {
  return {
    name: values.name,
    type: values.type,
    bankId: values.bankId,
    currency: values.currency,
    initialBalanceMinor: parseAmountToMinor(values.balance, values.currency) ?? 0,
    taeBps: parseTaeBps(values.tae),
    includeInTotal: values.includeInTotal,
  };
}
