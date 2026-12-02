'use client';

import { useState } from 'react';
import {
  createInstallmentPlan,
  decimalString,
  formatMinor,
  installmentAmounts,
  installmentCountForEndDate,
  installmentDueDate,
  installmentDueDateFor,
  money,
  parseAmountToMinor,
  resolveInstallmentPlanInput,
  updateInstallmentPlan,
  type Account,
  type Frequency,
  type InstallmentPlan,
} from '@akari/domain';
import {
  AmountField,
  Button,
  Card,
  DateField,
  SelectField,
  SlidingTabs,
  Stack,
  TextField,
  useToast,
} from '@akari/ui';
import { useData } from '../providers';
import { frequencyOptions } from '../../lib/options';
import { appNow, appTodayKey } from '../../lib/clock';
import { errorMessage, formatLongDate } from '../../lib/format';

type SplitMode = 'equal' | 'custom';

const splitModeOptions: Array<{ value: SplitMode; label: string; description: string }> = [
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

export function InstallmentPlanForm({
  accounts,
  account,
  plan,
  formId = 'installment-plan-form',
  showActions = true,
  framed = true,
  onSaved,
  onCancel,
  onSavingChange,
}: {
  accounts: Account[];
  /** Cuenta fija: se usa al crear desde una cuenta. */
  account?: Account;
  /** Plan que se edita; sin él el formulario crea uno nuevo. */
  plan?: InstallmentPlan;
  formId?: string;
  showActions?: boolean;
  framed?: boolean;
  onSaved?: () => void;
  onCancel?: () => void;
  onSavingChange?: (saving: boolean) => void;
}) {
  const { repositories } = useData();
  const { toast } = useToast();
  const [accountId, setAccountId] = useState(plan?.accountId ?? account?.id ?? accounts[0]?.id ?? '');
  const [concept, setConcept] = useState(plan?.concept ?? '');
  const [total, setTotal] = useState(
    plan ? decimalString(money(plan.totalMinor, plan.currency)).replace('.', ',') : '',
  );
  const [installments, setInstallments] = useState(plan ? String(plan.installments) : '');
  const [installmentAmount, setInstallmentAmount] = useState(() => {
    if (!plan) return '';
    const fixedCount =
      (plan.downPaymentMinor != null ? 1 : 0) + (plan.finalPaymentMinor != null ? 1 : 0);
    if (plan.installments - fixedCount <= 0) return '';
    const amounts = installmentAmounts(plan);
    const index = plan.downPaymentMinor != null ? 1 : 0;
    const amount = amounts[index] ?? 0;
    return amount > 0 ? decimalString(money(amount, plan.currency)).replace('.', ',') : '';
  });
  const [endDate, setEndDate] = useState(() =>
    plan ? installmentDueDate(plan, plan.installments - 1) : '',
  );
  const [paidInstallments, setPaidInstallments] = useState('0');
  const [firstDueDate, setFirstDueDate] = useState(plan?.firstDueDate ?? appTodayKey());
  const [frequency, setFrequency] = useState<Frequency>(plan?.frequency ?? 'monthly');
  const [split, setSplit] = useState<SplitMode>(
    plan?.downPaymentMinor != null || plan?.finalPaymentMinor != null ? 'custom' : 'equal',
  );
  const [downPayment, setDownPayment] = useState(
    plan?.downPaymentMinor != null
      ? decimalString(money(plan.downPaymentMinor, plan.currency)).replace('.', ',')
      : '',
  );
  const [finalPayment, setFinalPayment] = useState(
    plan?.finalPaymentMinor != null
      ? decimalString(money(plan.finalPaymentMinor, plan.currency)).replace('.', ',')
      : '',
  );
  const [principal, setPrincipal] = useState(
    plan?.principalMinor != null
      ? decimalString(money(plan.principalMinor, plan.currency)).replace('.', ',')
      : '',
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const selectedAccount =
    (plan ? undefined : account) ?? accounts.find((candidate) => candidate.id === accountId);
  const currency = selectedAccount?.currency ?? 'EUR';
  const editing = Boolean(plan);

  const resolve = () =>
    resolveInstallmentPlanInput({
      firstDueDate,
      frequency,
      totalMinor: parseAmountToMinor(total, currency),
      installments: installments.trim() ? Number(installments.replace(',', '.')) : null,
      installmentAmountMinor: parseAmountToMinor(installmentAmount, currency),
      endDate: endDate || null,
      downPaymentMinor:
        split === 'custom' ? parseAmountToMinor(downPayment, currency) : null,
      finalPaymentMinor:
        split === 'custom' ? parseAmountToMinor(finalPayment, currency) : null,
    });

  const fillFromEndDate = (nextEndDate: string, nextFirstDate = firstDueDate) => {
    try {
      const resolved = resolveInstallmentPlanInput({
        firstDueDate: nextFirstDate,
        frequency,
        totalMinor: parseAmountToMinor(total, currency),
        installmentAmountMinor: parseAmountToMinor(installmentAmount, currency),
        endDate: nextEndDate,
        downPaymentMinor:
          split === 'custom' ? parseAmountToMinor(downPayment, currency) : null,
        finalPaymentMinor:
          split === 'custom' ? parseAmountToMinor(finalPayment, currency) : null,
      });
      setInstallments(String(resolved.installments));
      if (!total.trim()) {
        setTotal(decimalString(money(resolved.totalMinor, currency)).replace('.', ','));
      }
      if (!installmentAmount.trim() && resolved.installmentAmountMinor > 0) {
        setInstallmentAmount(
          decimalString(money(resolved.installmentAmountMinor, currency)).replace('.', ','),
        );
      }
      setEndDate(resolved.endDate);
    } catch {
      // Mientras faltan datos no se rellena nada.
    }
  };
  const fillFromAmount = (
    nextAmount: string,
    nextCount = installments,
    syncCount = true,
    nextFirstDate = firstDueDate,
  ) => {
    try {
      const resolved = resolveInstallmentPlanInput({
        firstDueDate: nextFirstDate,
        frequency,
        totalMinor: nextAmount.trim() ? null : parseAmountToMinor(total, currency),
        installments: nextCount.trim() ? Number(nextCount.replace(',', '.')) : null,
        installmentAmountMinor: parseAmountToMinor(nextAmount, currency),
        endDate: endDate || null,
        downPaymentMinor:
          split === 'custom' ? parseAmountToMinor(downPayment, currency) : null,
        finalPaymentMinor:
          split === 'custom' ? parseAmountToMinor(finalPayment, currency) : null,
      });
      setTotal(decimalString(money(resolved.totalMinor, currency)).replace('.', ','));
      if (!nextAmount.trim() && resolved.installmentAmountMinor > 0) {
        setInstallmentAmount(
          decimalString(money(resolved.installmentAmountMinor, currency)).replace('.', ','),
        );
      }
      if (syncCount) setInstallments(String(resolved.installments));
      setEndDate(resolved.endDate);
    } catch {
      // Mientras faltan datos no se rellena nada.
    }
  };
  const fillFromTotal = (nextTotal: string) => {
    try {
      const resolved = resolveInstallmentPlanInput({
        firstDueDate,
        frequency,
        totalMinor: parseAmountToMinor(nextTotal, currency),
        installments: installments.trim() ? Number(installments.replace(',', '.')) : null,
        endDate: endDate || null,
        installmentAmountMinor: parseAmountToMinor(installmentAmount, currency),
        downPaymentMinor:
          split === 'custom' ? parseAmountToMinor(downPayment, currency) : null,
        finalPaymentMinor:
          split === 'custom' ? parseAmountToMinor(finalPayment, currency) : null,
      });
      if (!installments.trim()) setInstallments(String(resolved.installments));
      if (resolved.installmentAmountMinor > 0) {
        setInstallmentAmount(
          decimalString(money(resolved.installmentAmountMinor, currency)).replace('.', ','),
        );
      }
      setEndDate(resolved.endDate);
    } catch {
      // Mientras faltan datos no se rellena nada.
    }
  };

  const endDateFromCount = (nextCount: string, nextFirstDate = firstDueDate) => {
    const count = Number(nextCount.replace(',', '.'));
    if (!Number.isInteger(count) || count < 2) return;
    setEndDate(installmentDueDateFor(nextFirstDate, frequency, count - 1));
  };
  const countFromEndDate = (nextEndDate: string, nextFirstDate = firstDueDate) => {
    const resolved = installmentCountForEndDate(nextFirstDate, frequency, nextEndDate);
    if (resolved.installments >= 2) setInstallments(String(resolved.installments));
  };

  let summary: ReturnType<typeof resolveInstallmentPlanInput> | null = null;
  try {
    summary = resolve();
  } catch {
    summary = null;
  }

  const customSummaryParts: string[] = [];
  if (summary && split === 'custom') {
    if (summary.downPaymentMinor != null) {
      customSummaryParts.push(`Entrada ${formatMinor(summary.downPaymentMinor, currency)}`);
    }
    if (summary.installmentAmountMinor > 0) {
      customSummaryParts.push(`cuota habitual ${formatMinor(summary.installmentAmountMinor, currency)}`);
    }
    if (summary.finalPaymentMinor != null) {
      customSummaryParts.push(`pago final ${formatMinor(summary.finalPaymentMinor, currency)}`);
    }
  }

  const principalInput = parseAmountToMinor(principal, currency);
  const principalExceedsTotal =
    summary != null && principalInput != null && principalInput > summary.totalMinor;
  const interestPreview =
    summary &&
    principalInput != null &&
    principalInput > 0 &&
    principalInput <= summary.totalMinor
      ? {
          minor: summary.totalMinor - principalInput,
          percent: Math.round(((summary.totalMinor - principalInput) / principalInput) * 1000) / 10,
        }
      : null;
  const missingToCoverCapital =
    principalExceedsTotal && summary && principalInput != null
      ? principalInput - summary.totalMinor
      : null;
  const interestSummary =
    interestPreview != null
      ? ` · intereses ${formatMinor(interestPreview.minor, currency)} (${interestPreview.percent.toLocaleString('es-ES')} %)`
      : '';

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const nextErrors: Record<string, string> = {};
    if (!selectedAccount) nextErrors.accountId = 'Selecciona una cuenta';
    if (!concept.trim()) nextErrors.concept = 'El concepto es obligatorio';
    const totalMinor = parseAmountToMinor(total, currency);
    if (total.trim() && (totalMinor === null || totalMinor <= 0)) {
      nextErrors.totalMinor = 'El importe total debe ser mayor que cero';
    }
    const count = installments.trim() ? Number(installments.replace(',', '.')) : null;
    if (installments.trim() && (count === null || !Number.isInteger(count) || count < 2)) {
      nextErrors.installments = 'El plan debe tener al menos dos cuotas';
    } else if (
      plan &&
      count !== null &&
      Number.isInteger(count) &&
      count < plan.paidInstallments
    ) {
      nextErrors.installments = 'No puede haber menos cuotas que las ya pagadas';
    }
    const amountMinor = parseAmountToMinor(installmentAmount, currency);
    if (installmentAmount.trim() && (amountMinor === null || amountMinor <= 0)) {
      nextErrors.installmentAmountMinor = 'El importe de cada cuota debe ser mayor que cero';
    }
    if (endDate && endDate < firstDueDate) {
      nextErrors.endDate = 'La fecha de fin no puede ser anterior a la primera cuota';
    }
    const downMinor = split === 'custom' ? parseAmountToMinor(downPayment, currency) : null;
    if (split === 'custom' && downPayment.trim() && (downMinor === null || downMinor <= 0)) {
      nextErrors.downPaymentMinor = 'La entrada debe ser mayor que cero';
    }
    const finalMinor = split === 'custom' ? parseAmountToMinor(finalPayment, currency) : null;
    if (split === 'custom' && finalPayment.trim() && (finalMinor === null || finalMinor <= 0)) {
      nextErrors.finalPaymentMinor = 'El pago final debe ser mayor que cero';
    }
    const principalMinor = parseAmountToMinor(principal, currency);
    if (principal.trim() && (principalMinor === null || principalMinor <= 0)) {
      nextErrors.principalMinor = 'El capital debe ser mayor que cero';
    }
    if (!firstDueDate) nextErrors.firstDueDate = 'La primera cuota es obligatoria';
    const paid = Number(paidInstallments.replace(',', '.'));
    if (!Number.isInteger(paid) || paid < 0) {
      nextErrors.paidInstallments = 'Las cuotas ya pagadas deben ser un número entero';
    }
    if (Object.keys(nextErrors).length === 0) {
      try {
        const resolved = resolve();
        if (principalMinor != null && principalMinor > resolved.totalMinor) {
          nextErrors.principalMinor = 'El capital no puede superar el importe total';
        }
      } catch (error) {
        const field =
          error instanceof Error && 'field' in error
            ? (error as { field?: string }).field
            : undefined;
        nextErrors[field ?? 'installments'] = errorMessage(error, 'Revisa los datos del plan');
      }
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSaving(true);
    onSavingChange?.(true);
    try {
      if (plan) {
        await updateInstallmentPlan(repositories, plan.id, {
          accountId: selectedAccount?.id ?? plan.accountId,
          concept,
          totalMinor,
          installments: count,
          installmentAmountMinor: amountMinor,
          endDate: endDate || null,
          firstDueDate,
          frequency,
          downPaymentMinor: split === 'custom' ? downMinor : null,
          finalPaymentMinor: split === 'custom' ? finalMinor : null,
          principalMinor,
        });
      } else {
        await createInstallmentPlan(repositories, {
          accountId: selectedAccount!.id,
          concept,
          totalMinor,
          installments: count,
          installmentAmountMinor: amountMinor,
          endDate: endDate || null,
          firstDueDate,
          frequency,
          paidInstallments: paid,
          downPaymentMinor: split === 'custom' ? downMinor : null,
          finalPaymentMinor: split === 'custom' ? finalMinor : null,
          principalMinor,
        }, { today: appNow() });
      }
      toast({
        title: plan ? 'Plan actualizado' : 'Plan de plazos creado',
        tone: 'success',
      });
      onSaved?.();
    } catch (error) {
      const field =
        error instanceof Error && 'field' in error ? (error as { field?: string }).field : undefined;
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

  const form = (
    <form id={formId} onSubmit={submit} noValidate>
      <Stack gap={4}>
        <SlidingTabs
          ariaLabel="Reparto de las cuotas"
          options={splitModeOptions}
          value={split}
          onChange={(value) => {
            setSplit(value);
            setErrors({});
          }}
        />
        {account || (plan && accounts.length < 2) ? null : (
          <SelectField
            label="Cuenta"
            value={accountId}
            onValueChange={setAccountId}
            options={accounts.map((candidate) => ({
              value: candidate.id,
              label: `${candidate.name} · ${candidate.currency}`,
            }))}
            error={errors.accountId}
            required
          />
        )}
        <TextField
          label="Concepto"
          value={concept}
          onChange={(event) => setConcept(event.target.value)}
          error={errors.concept}
          required
          autoComplete="off"
        />
        <p className="border-l-2 border-accent-strong pl-3 text-ui-11 text-text-secondary">
          Introduce los datos que recuerdes. Con al menos dos de los campos podemos calcular todo de
          forma automática.
        </p>
        <div className="grid gap-4 md:grid-cols-2">
          <DateField
            label="Primera cuota"
            value={firstDueDate}
            onValueChange={(value) => {
              setFirstDueDate(value);
              if (endDate) {
                countFromEndDate(endDate, value);
                fillFromEndDate(endDate, value);
              } else {
                endDateFromCount(installments, value);
                fillFromAmount(installmentAmount, installments, false, value);
              }
            }}
            error={errors.firstDueDate}
            required
          />
          <DateField
            label="Fecha de la última cuota"
            value={endDate}
            onValueChange={(value) => {
              setEndDate(value);
              countFromEndDate(value);
              fillFromEndDate(value);
            }}
            error={errors.endDate}
          />
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <TextField
            label="Número de cuotas"
            value={installments}
            inputMode="numeric"
            onChange={(event) => {
              const next = event.target.value;
              setInstallments(next);
              endDateFromCount(next);
              fillFromAmount(installmentAmount, next, false);
            }}
            error={errors.installments}
          />
          {editing ? null : (
            <TextField
              label="Cuotas ya pagadas"
              value={paidInstallments}
              inputMode="numeric"
              onChange={(event) => setPaidInstallments(event.target.value)}
              error={errors.paidInstallments}
              help="Déjalo en 0: las cuotas anteriores al alta cuentan como pagadas y no crean movimientos. Indica un número mayor si pagaste cuotas posteriores."
            />
          )}
        </div>
        {split === 'custom' ? (
          <div className="grid gap-4 md:grid-cols-2">
            <AmountField
              label="Entrada"
              value={downPayment}
              currency={currency}
              onChange={(event) => setDownPayment(event.target.value)}
              placeholder="0,00"
              error={errors.downPaymentMinor}
              help="Primera cuota. Déjala vacía si es igual que el resto."
            />
            <AmountField
              label="Pago final"
              value={finalPayment}
              currency={currency}
              onChange={(event) => setFinalPayment(event.target.value)}
              placeholder="0,00"
              error={errors.finalPaymentMinor}
              help="Última cuota. Déjalo vacío si es igual que el resto."
            />
          </div>
        ) : null}
        <div className="grid gap-4 md:grid-cols-2">
          <AmountField
            label="Capital financiado"
            value={principal}
            currency={currency}
            onChange={(event) => setPrincipal(event.target.value)}
            placeholder="0,00"
            error={errors.principalMinor}
            help="Lo que costaría sin intereses. Si lo indicas, calculamos los intereses."
          />
          <AmountField
            label="Importe de cada cuota"
            value={installmentAmount}
            currency={currency}
            onChange={(event) => {
              const next = event.target.value;
              setInstallmentAmount(next);
              fillFromAmount(next);
            }}
            placeholder="0,00"
            error={errors.installmentAmountMinor}
            help="Cuota habitual."
          />
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <AmountField
            label="Importe total"
            value={total}
            currency={currency}
            onChange={(event) => {
              const next = event.target.value;
              setTotal(next);
              fillFromTotal(next);
            }}
            placeholder="0,00"
            error={errors.totalMinor}
            help="Cantidad total a pagar."
          />
          <div className="flex flex-col gap-1.5">
            <span className="text-ui-12-strong text-text-primary">Intereses calculados</span>
            <div
              className={`flex h-16 items-center justify-between gap-2 rounded-lg border bg-surface-sunken px-4 ${
                principalExceedsTotal ? 'border-status-danger' : 'border-border-subtle'
              }`}
            >
              <span className="font-tabular text-ui-20-strong text-text-primary">
                {interestPreview ? formatMinor(interestPreview.minor, currency) : '—'}
              </span>
              {interestPreview ? (
                <span className="shrink-0 text-ui-12-strong text-text-secondary">
                  {interestPreview.percent.toLocaleString('es-ES')} %
                </span>
              ) : null}
            </div>
            <div className="min-h-4 text-ui-11">
              <p
                className={
                  principalExceedsTotal ? 'text-status-danger-text' : 'text-text-secondary'
                }
              >
                {principalExceedsTotal && missingToCoverCapital != null
                  ? `El capital supera el importe total en ${formatMinor(missingToCoverCapital, currency)}. Revisa la cuota o el número de cuotas.`
                  : interestPreview
                    ? 'Sobre el capital financiado.'
                    : 'Indica el capital para calcularlos.'}
              </p>
            </div>
          </div>
        </div>
        <SelectField
          label="Frecuencia"
          value={frequency}
          onValueChange={(value) => setFrequency(value as Frequency)}
          options={frequencyOptions}
        />
        {summary ? (
          <p className="text-ui-11 text-text-secondary" data-installment-summary>
            {customSummaryParts.length > 0
              ? `${customSummaryParts.join(' · ')} · ${summary.installments} cuotas · última el ${formatLongDate(summary.endDate)}${interestSummary} · total ${formatMinor(summary.totalMinor, currency)}`
              : `${summary.installments} cuotas de ≈ ${formatMinor(summary.installmentAmountMinor, currency)} · última el ${formatLongDate(summary.endDate)}${interestSummary} · total ${formatMinor(summary.totalMinor, currency)}`}
          </p>
        ) : null}
        {showActions ? (
          <div className="flex flex-wrap justify-end gap-2 pt-2">
            <Button variant="tertiary" onClick={onCancel}>
              Cancelar
            </Button>
            <Button type="submit" loading={saving}>
              {plan ? 'Guardar cambios' : 'Crear plan'}
            </Button>
          </div>
        ) : null}
      </Stack>
    </form>
  );

  return framed ? <Card padding="lg">{form}</Card> : form;
}
