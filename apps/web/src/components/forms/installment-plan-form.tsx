'use client';

import { useState } from 'react';
import {
  createInstallmentPlan,
  decimalString,
  formatMinor,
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
  Stack,
  TextField,
  useToast,
} from '@akari/ui';
import { useData } from '../providers';
import { frequencyOptions } from '../../lib/options';
import { appTodayKey } from '../../lib/clock';
import { errorMessage, formatLongDate } from '../../lib/format';

type DataMode = 'total-count' | 'total-end' | 'amount-count' | 'amount-end';

const dataModeOptions: Array<{ value: DataMode; label: string }> = [
  { value: 'total-count', label: 'Importe total y número de cuotas' },
  { value: 'total-end', label: 'Importe total y fecha de fin' },
  { value: 'amount-count', label: 'Importe de cada cuota y número de cuotas' },
  { value: 'amount-end', label: 'Importe de cada cuota y fecha de fin' },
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
  const [mode, setMode] = useState<DataMode>('total-count');
  const [total, setTotal] = useState(
    plan ? decimalString(money(plan.totalMinor, plan.currency)).replace('.', ',') : '',
  );
  const [installments, setInstallments] = useState(plan ? String(plan.installments) : '3');
  const [installmentAmount, setInstallmentAmount] = useState('');
  const [endDate, setEndDate] = useState('');
  const [paidInstallments, setPaidInstallments] = useState('0');
  const [firstDueDate, setFirstDueDate] = useState(plan?.firstDueDate ?? appTodayKey());
  const [frequency, setFrequency] = useState<Frequency>(plan?.frequency ?? 'monthly');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const selectedAccount =
    (plan ? undefined : account) ?? accounts.find((candidate) => candidate.id === accountId);
  const currency = selectedAccount?.currency ?? 'EUR';
  const editing = Boolean(plan);
  const usesTotal = editing || mode === 'total-count' || mode === 'total-end';
  const usesCount = editing || mode === 'total-count' || mode === 'amount-count';
  const usesAmount = !editing && (mode === 'amount-count' || mode === 'amount-end');
  const usesEndDate = !editing && (mode === 'total-end' || mode === 'amount-end');

  const resolve = () =>
    resolveInstallmentPlanInput({
      firstDueDate,
      frequency,
      totalMinor: usesTotal ? parseAmountToMinor(total, currency) : null,
      installments: usesCount ? Number(installments.replace(',', '.')) : null,
      installmentAmountMinor: usesAmount
        ? parseAmountToMinor(installmentAmount, currency)
        : null,
      endDate: usesEndDate ? endDate : null,
    });

  let summary: ReturnType<typeof resolveInstallmentPlanInput> | null = null;
  try {
    summary = resolve();
  } catch {
    summary = null;
  }

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const nextErrors: Record<string, string> = {};
    if (!selectedAccount) nextErrors.accountId = 'Selecciona una cuenta';
    if (!concept.trim()) nextErrors.concept = 'El concepto es obligatorio';
    const totalMinor = usesTotal ? parseAmountToMinor(total, currency) : null;
    if (usesTotal && (totalMinor === null || totalMinor <= 0)) {
      nextErrors.totalMinor = 'El importe total debe ser mayor que cero';
    }
    const count = usesCount ? Number(installments.replace(',', '.')) : null;
    if (usesCount && (count === null || !Number.isInteger(count) || count < 2)) {
      nextErrors.installments = 'El plan debe tener al menos dos cuotas';
    } else if (
      plan &&
      count !== null &&
      Number.isInteger(count) &&
      count < plan.paidInstallments
    ) {
      nextErrors.installments = 'No puede haber menos cuotas que las ya pagadas';
    }
    const amountMinor = usesAmount ? parseAmountToMinor(installmentAmount, currency) : null;
    if (usesAmount && (amountMinor === null || amountMinor <= 0)) {
      nextErrors.installmentAmountMinor = 'El importe de cada cuota debe ser mayor que cero';
    }
    if (usesEndDate && !endDate) nextErrors.endDate = 'La fecha de fin es obligatoria';
    if (!firstDueDate) nextErrors.firstDueDate = 'La primera cuota es obligatoria';
    const paid = Number(paidInstallments.replace(',', '.'));
    if (!Number.isInteger(paid) || paid < 0) {
      nextErrors.paidInstallments = 'Las cuotas ya pagadas deben ser un número entero';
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
          totalMinor: totalMinor!,
          installments: count!,
          firstDueDate,
          frequency,
        });
      } else {
        await createInstallmentPlan(repositories, {
          accountId: selectedAccount!.id,
          concept,
          totalMinor: usesTotal ? totalMinor : null,
          installments: usesCount ? count : null,
          installmentAmountMinor: usesAmount ? amountMinor : null,
          endDate: usesEndDate ? endDate : null,
          firstDueDate,
          frequency,
          paidInstallments: paid,
        });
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
        {editing ? null : (
          <SelectField
            label="¿Qué datos recuerdas?"
            value={mode}
            onValueChange={(value) => {
              setMode(value as DataMode);
              setErrors({});
            }}
            options={dataModeOptions}
          />
        )}
        <div className="grid gap-4 md:grid-cols-2">
          {usesTotal ? (
            <AmountField
              label="Importe total"
              value={total}
              currency={currency}
              onChange={(event) => setTotal(event.target.value)}
              placeholder="0,00"
              error={errors.totalMinor}
              help="Se reparte entre las cuotas."
              required
            />
          ) : (
            <AmountField
              label="Importe de cada cuota"
              value={installmentAmount}
              currency={currency}
              onChange={(event) => setInstallmentAmount(event.target.value)}
              placeholder="0,00"
              error={errors.installmentAmountMinor}
              required
            />
          )}
          {usesCount ? (
            <TextField
              label="Número de cuotas"
              value={installments}
              inputMode="numeric"
              onChange={(event) => setInstallments(event.target.value)}
              error={errors.installments}
              required
            />
          ) : (
            <DateField
              label="Fecha de la última cuota"
              value={endDate}
              onValueChange={setEndDate}
              error={errors.endDate}
              required
            />
          )}
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <DateField
            label="Primera cuota"
            value={firstDueDate}
            onValueChange={setFirstDueDate}
            error={errors.firstDueDate}
            required
          />
          <SelectField
            label="Frecuencia"
            value={frequency}
            onValueChange={(value) => setFrequency(value as Frequency)}
            options={frequencyOptions}
          />
        </div>
        {editing ? null : (
          <TextField
            label="Cuotas ya pagadas"
            value={paidInstallments}
            inputMode="numeric"
            onChange={(event) => setPaidInstallments(event.target.value)}
            error={errors.paidInstallments}
            help="Déjalo en 0 si empiezas ahora. Sirve para hipotecas y préstamos en curso."
          />
        )}
        {summary ? (
          <p className="text-ui-11 text-text-secondary" data-installment-summary>
            {summary.installments} cuotas de ≈ {formatMinor(summary.installmentAmountMinor, currency)}{' '}
            · última el {formatLongDate(summary.endDate)} · total{' '}
            {formatMinor(summary.totalMinor, currency)}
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
