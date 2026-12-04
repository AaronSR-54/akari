import {
  installmentAmounts,
  installmentDueDate,
  installmentInterest,
  installmentProgress,
  installmentStatus,
  nextInstallment,
  type InstallmentPlan,
} from '@akari/domain';
import { planPaymentEntries } from './payment-entries';

export function buildInstallmentDetailView({
  plan,
  today,
}: {
  plan: InstallmentPlan;
  today: string;
}) {
  const progress = installmentProgress(plan);
  const interest = installmentInterest(plan);
  const status = installmentStatus(plan);
  const next = nextInstallment(plan);
  const amounts = installmentAmounts(plan);
  const lastDueDate = installmentDueDate(plan, amounts.length - 1);
  const heroAmount = next?.amountMinor ?? amounts[0] ?? plan.totalMinor;
  const entries = planPaymentEntries(plan, today, { includeUnpaid: !plan.finishedAt });

  return { progress, interest, status, next, amounts, lastDueDate, heroAmount, entries };
}
