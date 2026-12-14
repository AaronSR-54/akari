import {
  decimalString,
  formatMinor,
  installmentAmounts,
  installmentCountForEndDate,
  installmentDueDate,
  installmentDueDateFor,
  money,
  parseAmountToMinor,
  resolveInstallmentPlanInput,
  type Account,
  type Frequency,
  type InstallmentPlan,
  type InstallmentPlanResolutionInput,
  type ResolvedInstallmentPlan,
} from '@akari/domain';
import { errorMessage, formatLongDate } from './format';

export type InstallmentSplitMode = 'equal' | 'custom';

export const splitModeOptions: Array<{
  value: InstallmentSplitMode;
  label: string;
  description: string;
}> = [
  {
    value: 'equal',
    label: 'Equitativo',
    description: 'Todas las cuotas tienen el mismo importe; los céntimos se reparten automáticamente.',
  },
  {
    value: 'custom',
    label: 'Personalizado',
    description: 'La primera cuota (entrada) y la última (pago final) pueden tener un importe distinto.',
  },
];

export type InstallmentPlanFormValues = {
  accountId: string;
  concept: string;
  category: string;
  total: string;
  installments: string;
  installmentAmount: string;
  endDate: string;
  paidInstallments: string;
  firstDueDate: string;
  frequency: Frequency;
  split: InstallmentSplitMode;
  downPayment: string;
  finalPayment: string;
  principal: string;
};

export type InstallmentInterest = {
  minor: number;
  percent: number;
};

export type InstallmentPlanFormValidation = {
  errors: Record<string, string>;
  resolved: ResolvedInstallmentPlan | null;
};

export function amountInput(minor: number, currency: string): string {
  return decimalString(money(minor, currency)).replace('.', ',');
}

export function initialInstallmentPlanValues({
  accounts,
  account,
  plan,
  today,
}: {
  accounts: Account[];
  account?: Account;
  plan?: InstallmentPlan;
  today: string;
}): InstallmentPlanFormValues {
  let installmentAmount = '';
  if (plan) {
    const fixedCount =
      (plan.downPaymentMinor != null ? 1 : 0) + (plan.finalPaymentMinor != null ? 1 : 0);
    if (plan.installments - fixedCount > 0) {
      const amounts = installmentAmounts(plan);
      const index = plan.downPaymentMinor != null ? 1 : 0;
      const amount = amounts[index] ?? 0;
      installmentAmount = amount > 0 ? amountInput(amount, plan.currency) : '';
    }
  }

  return {
    accountId: plan?.accountId ?? account?.id ?? accounts[0]?.id ?? '',
    concept: plan?.concept ?? '',
    category: plan?.category ?? 'Otros',
    total: plan ? amountInput(plan.totalMinor, plan.currency) : '',
    installments: plan ? String(plan.installments) : '',
    installmentAmount,
    endDate: plan ? installmentDueDate(plan, plan.installments - 1) : '',
    paidInstallments: '0',
    firstDueDate: plan?.firstDueDate ?? today,
    frequency: plan?.frequency ?? 'monthly',
    split:
      plan?.downPaymentMinor != null || plan?.finalPaymentMinor != null ? 'custom' : 'equal',
    downPayment:
      plan?.downPaymentMinor != null ? amountInput(plan.downPaymentMinor, plan.currency) : '',
    finalPayment:
      plan?.finalPaymentMinor != null ? amountInput(plan.finalPaymentMinor, plan.currency) : '',
    principal:
      plan?.principalMinor != null ? amountInput(plan.principalMinor, plan.currency) : '',
  };
}

export function selectInstallmentPlanAccount({
  accounts,
  account,
  plan,
  accountId,
}: {
  accounts: Account[];
  account?: Account;
  plan?: InstallmentPlan;
  accountId: string;
}): Account | undefined {
  return (plan ? undefined : account) ?? accounts.find((candidate) => candidate.id === accountId);
}

function resolutionInput(
  values: InstallmentPlanFormValues,
  currency: string,
): InstallmentPlanResolutionInput {
  return {
    firstDueDate: values.firstDueDate,
    frequency: values.frequency,
    totalMinor: parseAmountToMinor(values.total, currency),
    installments: values.installments.trim()
      ? Number(values.installments.replace(',', '.'))
      : null,
    installmentAmountMinor: parseAmountToMinor(values.installmentAmount, currency),
    endDate: values.endDate || null,
    downPaymentMinor:
      values.split === 'custom' ? parseAmountToMinor(values.downPayment, currency) : null,
    finalPaymentMinor:
      values.split === 'custom' ? parseAmountToMinor(values.finalPayment, currency) : null,
  };
}

export function resolveInstallmentPlanForm(
  values: InstallmentPlanFormValues,
  currency: string,
): ResolvedInstallmentPlan {
  return resolveInstallmentPlanInput(resolutionInput(values, currency));
}

export function fillInstallmentPlanFromEndDate(
  values: InstallmentPlanFormValues,
  nextEndDate: string,
  currency: string,
  nextFirstDate = values.firstDueDate,
): Partial<InstallmentPlanFormValues> {
  try {
    const resolved = resolveInstallmentPlanInput({
      firstDueDate: nextFirstDate,
      frequency: values.frequency,
      totalMinor: parseAmountToMinor(values.total, currency),
      installmentAmountMinor: parseAmountToMinor(values.installmentAmount, currency),
      endDate: nextEndDate,
      downPaymentMinor:
        values.split === 'custom' ? parseAmountToMinor(values.downPayment, currency) : null,
      finalPaymentMinor:
        values.split === 'custom' ? parseAmountToMinor(values.finalPayment, currency) : null,
    });

    const patch: Partial<InstallmentPlanFormValues> = {
      installments: String(resolved.installments),
      endDate: resolved.endDate,
    };
    if (!values.total.trim()) patch.total = amountInput(resolved.totalMinor, currency);
    if (!values.installmentAmount.trim() && resolved.installmentAmountMinor > 0) {
      patch.installmentAmount = amountInput(resolved.installmentAmountMinor, currency);
    }
    return patch;
  } catch {
    return {};
  }
}

export function fillInstallmentPlanFromAmount(
  values: InstallmentPlanFormValues,
  nextAmount: string,
  currency: string,
  {
    nextCount = values.installments,
    syncCount = true,
    nextFirstDate = values.firstDueDate,
  }: { nextCount?: string; syncCount?: boolean; nextFirstDate?: string } = {},
): Partial<InstallmentPlanFormValues> {
  try {
    const resolved = resolveInstallmentPlanInput({
      firstDueDate: nextFirstDate,
      frequency: values.frequency,
      totalMinor: nextAmount.trim() ? null : parseAmountToMinor(values.total, currency),
      installments: nextCount.trim() ? Number(nextCount.replace(',', '.')) : null,
      installmentAmountMinor: parseAmountToMinor(nextAmount, currency),
      endDate: values.endDate || null,
      downPaymentMinor:
        values.split === 'custom' ? parseAmountToMinor(values.downPayment, currency) : null,
      finalPaymentMinor:
        values.split === 'custom' ? parseAmountToMinor(values.finalPayment, currency) : null,
    });

    const patch: Partial<InstallmentPlanFormValues> = {
      total: amountInput(resolved.totalMinor, currency),
      endDate: resolved.endDate,
    };
    if (!nextAmount.trim() && resolved.installmentAmountMinor > 0) {
      patch.installmentAmount = amountInput(resolved.installmentAmountMinor, currency);
    }
    if (syncCount) patch.installments = String(resolved.installments);
    return patch;
  } catch {
    return {};
  }
}

export function fillInstallmentPlanFromTotal(
  values: InstallmentPlanFormValues,
  nextTotal: string,
  currency: string,
): Partial<InstallmentPlanFormValues> {
  try {
    const resolved = resolveInstallmentPlanInput({
      firstDueDate: values.firstDueDate,
      frequency: values.frequency,
      totalMinor: parseAmountToMinor(nextTotal, currency),
      installments: values.installments.trim()
        ? Number(values.installments.replace(',', '.'))
        : null,
      endDate: values.endDate || null,
      installmentAmountMinor: parseAmountToMinor(values.installmentAmount, currency),
      downPaymentMinor:
        values.split === 'custom' ? parseAmountToMinor(values.downPayment, currency) : null,
      finalPaymentMinor:
        values.split === 'custom' ? parseAmountToMinor(values.finalPayment, currency) : null,
    });

    const patch: Partial<InstallmentPlanFormValues> = { endDate: resolved.endDate };
    if (!values.installments.trim()) patch.installments = String(resolved.installments);
    if (resolved.installmentAmountMinor > 0) {
      patch.installmentAmount = amountInput(resolved.installmentAmountMinor, currency);
    }
    return patch;
  } catch {
    return {};
  }
}

export function endDateFromInstallmentCount(
  values: InstallmentPlanFormValues,
  nextCount: string,
  nextFirstDate = values.firstDueDate,
): Partial<InstallmentPlanFormValues> {
  const count = Number(nextCount.replace(',', '.'));
  if (!Number.isInteger(count) || count < 2) return {};
  return {
    endDate: installmentDueDateFor(nextFirstDate, values.frequency, count - 1),
  };
}

export function installmentCountFromEndDate(
  values: InstallmentPlanFormValues,
  nextEndDate: string,
  nextFirstDate = values.firstDueDate,
): Partial<InstallmentPlanFormValues> {
  const resolved = installmentCountForEndDate(nextFirstDate, values.frequency, nextEndDate);
  return resolved.installments >= 2 ? { installments: String(resolved.installments) } : {};
}

export function validateInstallmentPlanForm({
  values,
  accounts,
  account,
  plan,
  currency,
}: {
  values: InstallmentPlanFormValues;
  accounts: Account[];
  account?: Account;
  plan?: InstallmentPlan;
  currency: string;
}): InstallmentPlanFormValidation {
  const selectedAccount = selectInstallmentPlanAccount({
    accounts,
    account,
    plan,
    accountId: values.accountId,
  });
  const errors: Record<string, string> = {};

  if (!selectedAccount) errors.accountId = 'Selecciona una cuenta';
  if (!values.concept.trim()) errors.concept = 'El concepto es obligatorio';

  const totalMinor = parseAmountToMinor(values.total, currency);
  if (values.total.trim() && (totalMinor === null || totalMinor <= 0)) {
    errors.totalMinor = 'El importe total debe ser mayor que cero';
  }

  const count = values.installments.trim()
    ? Number(values.installments.replace(',', '.'))
    : null;
  if (values.installments.trim() && (count === null || !Number.isInteger(count) || count < 2)) {
    errors.installments = 'El plan debe tener al menos dos cuotas';
  } else if (
    plan &&
    count !== null &&
    Number.isInteger(count) &&
    count < plan.paidInstallments
  ) {
    errors.installments = 'No puede haber menos cuotas que las ya pagadas';
  }

  const amountMinor = parseAmountToMinor(values.installmentAmount, currency);
  if (
    values.installmentAmount.trim() &&
    (amountMinor === null || amountMinor <= 0)
  ) {
    errors.installmentAmountMinor = 'El importe de cada cuota debe ser mayor que cero';
  }

  if (values.endDate && values.endDate < values.firstDueDate) {
    errors.endDate = 'La fecha de fin no puede ser anterior a la primera cuota';
  }

  const downMinor =
    values.split === 'custom' ? parseAmountToMinor(values.downPayment, currency) : null;
  if (
    values.split === 'custom' &&
    values.downPayment.trim() &&
    (downMinor === null || downMinor <= 0)
  ) {
    errors.downPaymentMinor = 'La entrada debe ser mayor que cero';
  }

  const finalMinor =
    values.split === 'custom' ? parseAmountToMinor(values.finalPayment, currency) : null;
  if (
    values.split === 'custom' &&
    values.finalPayment.trim() &&
    (finalMinor === null || finalMinor <= 0)
  ) {
    errors.finalPaymentMinor = 'El pago final debe ser mayor que cero';
  }

  const principalMinor = parseAmountToMinor(values.principal, currency);
  if (
    values.principal.trim() &&
    (principalMinor === null || principalMinor <= 0)
  ) {
    errors.principalMinor = 'El capital debe ser mayor que cero';
  }

  if (!values.firstDueDate) errors.firstDueDate = 'La primera cuota es obligatoria';

  const paid = Number(values.paidInstallments.replace(',', '.'));
  if (!Number.isInteger(paid) || paid < 0) {
    errors.paidInstallments = 'Las cuotas ya pagadas deben ser un número entero';
  }

  let resolved: ResolvedInstallmentPlan | null = null;
  if (Object.keys(errors).length === 0) {
    try {
      resolved = resolveInstallmentPlanForm(values, currency);
      if (principalMinor != null && principalMinor > resolved.totalMinor) {
        errors.principalMinor = 'El capital no puede superar el importe total';
        resolved = null;
      }
    } catch (error) {
      const field =
        error instanceof Error && 'field' in error
          ? (error as { field?: string }).field
          : undefined;
      errors[field ?? 'installments'] = errorMessage(error, 'Revisa los datos del plan');
    }
  }

  return { errors, resolved };
}

export function calculateInstallmentInterest({
  summary,
  principal,
  currency,
}: {
  summary: ResolvedInstallmentPlan | null;
  principal: string;
  currency: string;
}): {
  interest: InstallmentInterest | null;
  principalExceedsTotal: boolean;
  missingToCoverCapital: number | null;
  interestSummary: string;
} {
  const principalInput = parseAmountToMinor(principal, currency);
  const principalExceedsTotal =
    summary != null && principalInput != null && principalInput > summary.totalMinor;
  const interest =
    summary &&
    principalInput != null &&
    principalInput > 0 &&
    principalInput <= summary.totalMinor
      ? {
          minor: summary.totalMinor - principalInput,
          percent:
            Math.round(((summary.totalMinor - principalInput) / principalInput) * 1000) / 10,
        }
      : null;
  const missingToCoverCapital =
    principalExceedsTotal && summary && principalInput != null
      ? principalInput - summary.totalMinor
      : null;
  const interestSummary =
    interest != null
      ? ` · intereses ${formatMinor(interest.minor, currency)} (${interest.percent.toLocaleString('es-ES')} %)`
      : '';

  return { interest, principalExceedsTotal, missingToCoverCapital, interestSummary };
}

export function installmentPlanCustomSummaryParts(
  summary: ResolvedInstallmentPlan | null,
  split: InstallmentSplitMode,
  currency: string,
): string[] {
  if (!summary || split !== 'custom') return [];
  const parts: string[] = [];
  if (summary.downPaymentMinor != null) {
    parts.push(`Entrada ${formatMinor(summary.downPaymentMinor, currency)}`);
  }
  if (summary.installmentAmountMinor > 0) {
    parts.push(`cuota habitual ${formatMinor(summary.installmentAmountMinor, currency)}`);
  }
  if (summary.finalPaymentMinor != null) {
    parts.push(`pago final ${formatMinor(summary.finalPaymentMinor, currency)}`);
  }
  return parts;
}

export function formatInstallmentPlanSummary({
  summary,
  customParts,
  interestSummary,
  currency,
}: {
  summary: ResolvedInstallmentPlan;
  customParts: string[];
  interestSummary: string;
  currency: string;
}): string {
  if (customParts.length > 0) {
    return `${customParts.join(' · ')} · ${summary.installments} cuotas · última el ${formatLongDate(summary.endDate)}${interestSummary} · total ${formatMinor(summary.totalMinor, currency)}`;
  }
  return `${summary.installments} cuotas de ≈ ${formatMinor(summary.installmentAmountMinor, currency)} · última el ${formatLongDate(summary.endDate)}${interestSummary} · total ${formatMinor(summary.totalMinor, currency)}`;
}

export function installmentInterestMessage({
  principalExceedsTotal,
  missingToCoverCapital,
  interest,
  currency,
}: {
  principalExceedsTotal: boolean;
  missingToCoverCapital: number | null;
  interest: InstallmentInterest | null;
  currency: string;
}): string {
  if (principalExceedsTotal && missingToCoverCapital != null) {
    return `El capital supera el importe total en ${formatMinor(missingToCoverCapital, currency)}. Revisa la cuota o el número de cuotas.`;
  }
  return interest ? 'Sobre el capital financiado.' : 'Indica el capital para calcularlos.';
}
