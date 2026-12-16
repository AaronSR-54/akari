'use client';

import { useState, type FormEvent } from 'react';
import {
  createRecurrence,
  updateRecurrence,
  type Account,
  type MovementType,
  type Recurrence,
} from '@akari/domain';
import { useToast } from '@akari/ui';
import { appNow, appTodayKey } from '../../lib/clock';
import { errorMessage } from '../../lib/format';
import {
  initialRecurrenceFormValues,
  recurrenceFixedAccount,
  recurrencePayload,
  selectRecurrenceAccount,
  validateRecurrenceForm,
  type RecurrenceFormValues,
} from '../../lib/recurrence-form';
import { useData } from '../../components/providers';

export function useRecurrenceForm({
  accounts,
  account,
  recurrence,
  onSaved,
  onSavingChange,
}: {
  accounts: Account[];
  account?: Account;
  recurrence?: Recurrence;
  onSaved?: () => void;
  onSavingChange?: (saving: boolean) => void;
}) {
  const { repositories } = useData();
  const { toast } = useToast();
  const [values, setValues] = useState<RecurrenceFormValues>(() =>
    initialRecurrenceFormValues({ accounts, account, recurrence, today: appTodayKey() }),
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const fixedAccount = recurrenceFixedAccount({ accounts, account, recurrence });
  const selectedAccount = selectRecurrenceAccount({
    accounts,
    account,
    recurrence,
    accountId: values.accountId,
  });
  const editing = Boolean(recurrence);

  const update = (patch: Partial<RecurrenceFormValues>) =>
    setValues((current) => ({ ...current, ...patch }));

  const setAccountId = (accountId: string) => update({ accountId });
  const setType = (type: MovementType) => update({ type });
  const setAmount = (amount: string) => update({ amount });
  const setConcept = (concept: string) => update({ concept });
  const setCategory = (category: string) => update({ category });
  const setFrequency = (frequency: string) =>
    update({ frequency: frequency as RecurrenceFormValues['frequency'] });
  const setNextDate = (nextDate: string) => update({ nextDate });
  const setEndDate = (endDate: string) => update({ endDate });

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors = validateRecurrenceForm({ values, account: selectedAccount });
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const payload = recurrencePayload({ values, account: selectedAccount });
    setSaving(true);
    onSavingChange?.(true);
    try {
      if (recurrence) {
        await updateRecurrence(
          repositories,
          recurrence.id,
          {
            type: payload.type,
            amountMinor: payload.amountMinor,
            concept: payload.concept,
            category: payload.category,
            frequency: payload.frequency,
            nextDate: payload.nextDate,
            endDate: payload.endDate,
          },
          { today: appNow() },
        );
        toast({ title: 'Recurrencia actualizada', tone: 'success' });
      } else {
        await createRecurrence(
          repositories,
          {
            accountId: selectedAccount!.id,
            type: payload.type,
            amountMinor: payload.amountMinor,
            concept: payload.concept,
            category: payload.category,
            frequency: payload.frequency,
            nextDate: payload.nextDate,
            endDate: payload.endDate,
          },
          { today: appNow() },
        );
        toast({ title: 'Recurrencia creada', tone: 'success' });
      }
      onSaved?.();
    } catch (error) {
      toast({
        title: 'Revisa los datos',
        description: errorMessage(
          error,
          editing
            ? 'No se ha podido actualizar la recurrencia'
            : 'No se ha podido crear la recurrencia',
        ),
        tone: 'error',
      });
    } finally {
      setSaving(false);
      onSavingChange?.(false);
    }
  };

  return {
    ...values,
    fixedAccount,
    selectedAccount,
    currency: selectedAccount?.currency ?? 'EUR',
    editing,
    errors,
    saving,
    setAccountId,
    setType,
    setAmount,
    setConcept,
    setCategory,
    setFrequency,
    setNextDate,
    setEndDate,
    submit,
  };
}
