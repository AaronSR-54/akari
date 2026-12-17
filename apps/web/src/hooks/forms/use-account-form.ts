'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  createAccount,
  updateAccount,
  type Account,
  type AccountType,
  type BankId,
} from '@akari/domain';
import { useToast } from '@akari/ui';
import {
  accountPayload,
  initialAccountFormValues,
  validateAccountForm,
  type AccountFormValues,
} from '../../lib/account-form';
import { appNow } from '../../lib/clock';
import { errorMessage } from '../../lib/format';
import { useData } from '../../components/providers';
import { useSettings } from '../data/settings';

export function useAccountForm({
  account,
  defaultCurrency,
  currentBalanceMinor,
  onSaved,
}: {
  account?: Account;
  defaultCurrency?: string;
  currentBalanceMinor?: number;
  onSaved: (account: Account) => void;
}) {
  const { repositories } = useData();
  const { toast } = useToast();
  const settings = useSettings();
  const currencyInitialised = useRef(false);
  const [values, setValues] = useState<AccountFormValues>(() =>
    initialAccountFormValues({
      account,
      defaultCurrency,
      primaryCurrency: settings?.primaryCurrency,
      currentBalanceMinor,
    }),
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (account || currencyInitialised.current) return;
    currencyInitialised.current = true;
    const preferred = defaultCurrency ?? settings?.primaryCurrency;
    if (preferred) {
      setValues((current) => ({ ...current, currency: preferred }));
    }
  }, [account, defaultCurrency, settings?.primaryCurrency]);

  const update = (patch: Partial<AccountFormValues>) =>
    setValues((current) => ({ ...current, ...patch }));

  const setName = (name: string) => update({ name });
  const setType = (type: string) => update({ type: type as AccountType });
  const setBankId = (bankId: string) => update({ bankId: bankId as BankId });
  const setCurrency = (currency: string) => update({ currency });
  const setBalance = (balance: string) => update({ balance });
  const setTae = (tae: string) => update({ tae });
  const setIncludeInTotal = (includeInTotal: boolean) => update({ includeInTotal });

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors = validateAccountForm(values, account ? 'edit' : 'create');
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSaving(true);
    try {
      const input = accountPayload(values);
      const saved = account
        ? await updateAccount(repositories, account.id, input, { today: appNow() })
        : await createAccount(repositories, input);
      toast({ title: account ? 'Cuenta actualizada' : 'Cuenta creada', tone: 'success' });
      onSaved(saved);
    } catch (error) {
      toast({
        title: 'Revisa los datos',
        description: errorMessage(error, 'No se ha podido guardar la cuenta'),
        tone: 'error',
      });
      setSaving(false);
    }
  };

  return {
    ...values,
    errors,
    saving,
    setName,
    setType,
    setBankId,
    setCurrency,
    setBalance,
    setTae,
    setIncludeInTotal,
    submit,
  };
}
