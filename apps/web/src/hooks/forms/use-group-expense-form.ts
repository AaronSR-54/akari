'use client';

import { useMemo, useState, type FormEvent } from 'react';
import {
  addGroupExpense,
  memberIncomesForMonth,
  monthKeyOfDate,
  updateGroupExpense,
  type Account,
  type Group,
  type GroupExpense,
  type Recurrence,
  type SplitMode,
} from '@akari/domain';
import { useToast } from '@akari/ui';
import { appTodayKey } from '../../lib/clock';
import { errorMessage } from '../../lib/format';
import {
  groupExpenseCurrencyChoices,
  groupExpenseDestinationName,
  groupExpensePayload,
  groupExpensePayerName,
  initialGroupExpenseFormValues,
  previewGroupExpense,
  resetGroupExpenseAfterSave,
  validateGroupExpenseForm,
  type GroupExpenseFormValues,
} from '../../lib/group-expense-form';
import { useData } from '../../components/providers';

export function useGroupExpenseForm({
  group,
  accounts,
  memberIncomes = {},
  recurrences,
  expense,
  onSaved,
  onSavingChange,
}: {
  group: Group;
  accounts: Account[];
  memberIncomes?: Record<string, number>;
  recurrences?: Recurrence[];
  expense?: GroupExpense;
  onSaved?: () => void;
  onSavingChange?: (saving: boolean) => void;
}) {
  const { repositories } = useData();
  const { toast } = useToast();
  const [values, setValues] = useState<GroupExpenseFormValues>(() =>
    initialGroupExpenseFormValues({ group, expense, today: appTodayKey() }),
  );
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const resolvedMemberIncomes = useMemo(
    () =>
      recurrences
        ? memberIncomesForMonth(group, recurrences, monthKeyOfDate(values.date))
        : memberIncomes,
    [group, memberIncomes, recurrences, values.date],
  );
  const preview = useMemo(
    () => previewGroupExpense({ group, values, memberIncomes: resolvedMemberIncomes }),
    [group, values, resolvedMemberIncomes],
  );
  const currencyChoices = useMemo(() => groupExpenseCurrencyChoices(group), [group]);
  const payerName = groupExpensePayerName(group, values.payerMemberId);
  const destination = groupExpenseDestinationName(accounts, values.accountId, group.name);

  const update = (patch: Partial<GroupExpenseFormValues>) =>
    setValues((current) => ({ ...current, ...patch }));

  const setConcept = (concept: string) => update({ concept });
  const setAmount = (amount: string) => update({ amount });
  const setCurrency = (currency: string) => update({ currency });
  const setRate = (rate: string) => update({ rate });
  const setPayerMemberId = (payerMemberId: string) => update({ payerMemberId });
  const setAccountId = (accountId: string) => update({ accountId });
  const setDate = (date: string) => update({ date });
  const setMode = (mode: SplitMode) => update({ mode });

  const setSelected = (memberId: string, checked: boolean) =>
    setValues((current) => ({
      ...current,
      selected: { ...current.selected, [memberId]: checked },
    }));

  const setPercentage = (memberId: string, percentage: string) =>
    setValues((current) => ({
      ...current,
      percentages: { ...current.percentages, [memberId]: percentage },
    }));

  const setFixed = (memberId: string, amount: string) =>
    setValues((current) => ({
      ...current,
      fixed: { ...current.fixed, [memberId]: amount },
    }));

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    const validation = validateGroupExpenseForm({ group, values, preview });
    if (!validation.canSubmit) {
      if (validation.error) setError(validation.error);
      return;
    }

    const payload = groupExpensePayload({ group, values, preview });
    setSaving(true);
    onSavingChange?.(true);
    try {
      if (expense) {
        await updateGroupExpense(repositories, expense.id, payload);
      } else {
        await addGroupExpense(repositories, payload);
      }
      toast({
        title: expense ? 'Gasto actualizado' : 'Gasto grupal guardado',
        tone: 'success',
      });
      if (!expense) {
        setValues((current) => ({ ...current, ...resetGroupExpenseAfterSave() }));
      }
      onSaved?.();
    } catch (saveError) {
      setError(errorMessage(saveError, 'No se ha podido guardar el gasto'));
    } finally {
      setSaving(false);
      onSavingChange?.(false);
    }
  };

  return {
    ...values,
    preview,
    resolvedMemberIncomes,
    memberIds: preview.memberIds,
    amountMinor: preview.amountMinor,
    groupTotal: preview.groupTotal,
    perShare: preview.perShare,
    equalShare: preview.equalShare,
    currencyChoices,
    payerName,
    destination,
    error,
    saving,
    setConcept,
    setAmount,
    setCurrency,
    setRate,
    setPayerMemberId,
    setAccountId,
    setDate,
    setMode,
    setSelected,
    setPercentage,
    setFixed,
    submit,
  };
}
