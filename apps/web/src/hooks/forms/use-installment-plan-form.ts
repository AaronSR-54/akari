'use client';

import { useMemo, useState, type FormEvent } from 'react';
import {
  createInstallmentPlan,
  parseAmountToMinor,
  updateInstallmentPlan,
  type Account,
  type Frequency,
  type InstallmentPlan,
} from '@akari/domain';
import { useToast } from '@akari/ui';
import { appNow, appTodayKey } from '../../lib/clock';
import { errorMessage } from '../../lib/format';
import {
  calculateInstallmentInterest,
  endDateFromInstallmentCount,
  fillInstallmentPlanFromAmount,
  fillInstallmentPlanFromEndDate,
  fillInstallmentPlanFromTotal,
  formatInstallmentPlanSummary,
  initialInstallmentPlanValues,
  installmentCountFromEndDate,
  installmentInterestMessage,
  installmentPlanCustomSummaryParts,
  resolveInstallmentPlanForm,
  selectInstallmentPlanAccount,
  validateInstallmentPlanForm,
  type InstallmentPlanFormValues,
  type InstallmentSplitMode,
} from '../../lib/installment-plan-form';
import { useData } from '../../components/providers';

export function useInstallmentPlanForm({
  accounts,
  account,
  plan,
  onSaved,
  onSavingChange,
}: {
  accounts: Account[];
  account?: Account;
  plan?: InstallmentPlan;
  onSaved?: () => void;
  onSavingChange?: (saving: boolean) => void;
}) {
  const { repositories } = useData();
  const { toast } = useToast();
  const [values, setValues] = useState<InstallmentPlanFormValues>(() =>
    initialInstallmentPlanValues({ accounts, account, plan, today: appTodayKey() }),
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const selectedAccount = selectInstallmentPlanAccount({
    accounts,
    account,
    plan,
    accountId: values.accountId,
  });
  const currency = selectedAccount?.currency ?? 'EUR';
  const editing = Boolean(plan);

  const currencyFor = (current: InstallmentPlanFormValues) =>
    selectInstallmentPlanAccount({
      accounts,
      account,
      plan,
      accountId: current.accountId,
    })?.currency ?? 'EUR';

  const update = (patch: Partial<InstallmentPlanFormValues>) =>
    setValues((current) => ({ ...current, ...patch }));

  const setAccountId = (accountId: string) => update({ accountId });
  const setConcept = (concept: string) => update({ concept });
  const setCategory = (category: string) => update({ category });
  const setPaidInstallments = (paidInstallments: string) => update({ paidInstallments });
  const setDownPayment = (downPayment: string) => update({ downPayment });
  const setFinalPayment = (finalPayment: string) => update({ finalPayment });
  const setPrincipal = (principal: string) => update({ principal });
  const setFrequency = (frequency: string) => update({ frequency: frequency as Frequency });

  const setSplit = (split: InstallmentSplitMode) => {
    setValues((current) => ({ ...current, split }));
    setErrors({});
  };

  const setTotal = (total: string) => {
    setValues((current) => ({
      ...current,
      total,
      ...fillInstallmentPlanFromTotal(current, total, currencyFor(current)),
    }));
  };

  const setInstallments = (installments: string) => {
    setValues((current) => {
      const currentCurrency = currencyFor(current);
      return {
        ...current,
        installments,
        ...endDateFromInstallmentCount(current, installments),
        ...fillInstallmentPlanFromAmount(current, current.installmentAmount, currentCurrency, {
          nextCount: installments,
          syncCount: false,
        }),
      };
    });
  };

  const setInstallmentAmount = (installmentAmount: string) => {
    setValues((current) => ({
      ...current,
      installmentAmount,
      ...fillInstallmentPlanFromAmount(current, installmentAmount, currencyFor(current)),
    }));
  };

  const setEndDate = (endDate: string) => {
    setValues((current) => ({
      ...current,
      endDate,
      ...installmentCountFromEndDate(current, endDate),
      ...fillInstallmentPlanFromEndDate(current, endDate, currencyFor(current)),
    }));
  };

  const setFirstDueDate = (firstDueDate: string) => {
    setValues((current) => {
      const currentCurrency = currencyFor(current);
      const patch = current.endDate
        ? {
            ...installmentCountFromEndDate(current, current.endDate, firstDueDate),
            ...fillInstallmentPlanFromEndDate(
              current,
              current.endDate,
              currentCurrency,
              firstDueDate,
            ),
          }
        : {
            ...endDateFromInstallmentCount(current, current.installments, firstDueDate),
            ...fillInstallmentPlanFromAmount(current, current.installmentAmount, currentCurrency, {
              nextCount: current.installments,
              syncCount: false,
              nextFirstDate: firstDueDate,
            }),
          };
      return { ...current, firstDueDate, ...patch };
    });
  };

  const summary = useMemo(() => {
    try {
      return resolveInstallmentPlanForm(values, currency);
    } catch {
      return null;
    }
  }, [values, currency]);

  const interest = useMemo(
    () => calculateInstallmentInterest({ summary, principal: values.principal, currency }),
    [summary, values.principal, currency],
  );

  const customSummaryParts = useMemo(
    () => installmentPlanCustomSummaryParts(summary, values.split, currency),
    [summary, values.split, currency],
  );

  const summaryText = useMemo(
    () =>
      summary
        ? formatInstallmentPlanSummary({
            summary,
            customParts: customSummaryParts,
            interestSummary: interest.interestSummary,
            currency,
          })
        : null,
    [summary, customSummaryParts, interest.interestSummary, currency],
  );

  const interestMessage = installmentInterestMessage({
    principalExceedsTotal: interest.principalExceedsTotal,
    missingToCoverCapital: interest.missingToCoverCapital,
    interest: interest.interest,
    currency,
  });

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const validation = validateInstallmentPlanForm({
      values,
      accounts,
      account,
      plan,
      currency,
    });
    setErrors(validation.errors);
    if (!validation.resolved || Object.keys(validation.errors).length > 0) return;

    const totalMinor = parseAmountToMinor(values.total, currency);
    const count = values.installments.trim()
      ? Number(values.installments.replace(',', '.'))
      : null;
    const amountMinor = parseAmountToMinor(values.installmentAmount, currency);
    const downMinor =
      values.split === 'custom' ? parseAmountToMinor(values.downPayment, currency) : null;
    const finalMinor =
      values.split === 'custom' ? parseAmountToMinor(values.finalPayment, currency) : null;
    const principalMinor = parseAmountToMinor(values.principal, currency);
    const paid = Number(values.paidInstallments.replace(',', '.'));

    setSaving(true);
    onSavingChange?.(true);
    try {
      if (plan) {
        await updateInstallmentPlan(repositories, plan.id, {
          accountId: selectedAccount?.id ?? plan.accountId,
          concept: values.concept,
          category: values.category,
          totalMinor,
          installments: count,
          installmentAmountMinor: amountMinor,
          endDate: values.endDate || null,
          firstDueDate: values.firstDueDate,
          frequency: values.frequency,
          downPaymentMinor: values.split === 'custom' ? downMinor : null,
          finalPaymentMinor: values.split === 'custom' ? finalMinor : null,
          principalMinor,
        });
      } else {
        await createInstallmentPlan(
          repositories,
          {
            accountId: selectedAccount!.id,
            concept: values.concept,
            category: values.category,
            totalMinor,
            installments: count,
            installmentAmountMinor: amountMinor,
            endDate: values.endDate || null,
            firstDueDate: values.firstDueDate,
            frequency: values.frequency,
            paidInstallments: paid,
            downPaymentMinor: values.split === 'custom' ? downMinor : null,
            finalPaymentMinor: values.split === 'custom' ? finalMinor : null,
            principalMinor,
          },
          { today: appNow() },
        );
      }
      toast({
        title: plan ? 'Plan actualizado' : 'Plan de plazos creado',
        tone: 'success',
      });
      onSaved?.();
    } catch (error) {
      const field =
        error instanceof Error && 'field' in error
          ? (error as { field?: string }).field
          : undefined;
      if (field) {
        setErrors({ [field]: errorMessage(error, 'Revisa los datos') });
      }
      toast({
        title: 'Revisa los datos',
        description: errorMessage(
          error,
          plan ? 'No se ha podido guardar el plan' : 'No se ha podido crear el plan',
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
    selectedAccount,
    currency,
    editing,
    summary,
    summaryText,
    interest: interest.interest,
    principalExceedsTotal: interest.principalExceedsTotal,
    missingToCoverCapital: interest.missingToCoverCapital,
    interestSummary: interest.interestSummary,
    interestMessage,
    errors,
    saving,
    setAccountId,
    setConcept,
    setCategory,
    setTotal,
    setInstallments,
    setInstallmentAmount,
    setEndDate,
    setFirstDueDate,
    setPaidInstallments,
    setFrequency,
    setSplit,
    setDownPayment,
    setFinalPayment,
    setPrincipal,
    submit,
  };
}
