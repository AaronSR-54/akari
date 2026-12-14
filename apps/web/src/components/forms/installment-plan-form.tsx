'use client';

import { formatMinor, type Account, type InstallmentPlan } from '@akari/domain';
import {
  AmountField,
  Button,
  Card,
  DateField,
  FormActions,
  SelectField,
  SlidingTabs,
  Stack,
  TextField,
} from '@akari/ui';
import { useInstallmentPlanForm } from '../../hooks/forms/use-installment-plan-form';
import { splitModeOptions } from '../../lib/installment-plan-form';
import { frequencyOptions, movementCategoryOptions } from '../../lib/options';
import { AccountSelect } from '../account-select';

export function InstallmentPlanForm({
  accounts,
  account,
  plan,
  formId = 'installment-plan-form',
  showActions = true,
  framed = true,
  onSaved,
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
  const {
    accountId,
    concept,
    category,
    total,
    installments,
    installmentAmount,
    endDate,
    paidInstallments,
    firstDueDate,
    frequency,
    split,
    downPayment,
    finalPayment,
    principal,
    currency,
    editing,
    summaryText,
    interest,
    principalExceedsTotal,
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
  } = useInstallmentPlanForm({ accounts, account, plan, onSaved, onSavingChange });

  const form = (
    <form id={formId} onSubmit={submit} noValidate>
      <Stack gap={4}>
        <SlidingTabs
          ariaLabel="Reparto de las cuotas"
          options={splitModeOptions}
          value={split}
          onChange={setSplit}
        />
        {account || (plan && accounts.length < 2) ? null : (
          <AccountSelect
            ariaLabel="Cuenta"
            label="Cuenta"
            value={accountId}
            onChange={setAccountId}
            accounts={accounts}
            emptyLabel="Selecciona una cuenta"
            allowEmpty={false}
            showIcon
            variant="field"
            error={errors.accountId}
            required
          />
        )}
        <div className="grid gap-4 md:grid-cols-2">
          <TextField
            label="Concepto"
            value={concept}
            onChange={(event) => setConcept(event.target.value)}
            error={errors.concept}
            required
            autoComplete="off"
          />
          <SelectField
            label="Categoría"
            value={category}
            onValueChange={setCategory}
            options={movementCategoryOptions}
          />
        </div>
        <p className="border-l-2 border-accent-strong pl-3 text-ui-11 text-text-secondary">
          Introduce los datos que recuerdes. Con al menos dos de los campos podemos calcular todo de
          forma automática.
        </p>
        <div className="grid gap-4 md:grid-cols-2">
          <DateField
            label="Primera cuota"
            value={firstDueDate}
            onValueChange={setFirstDueDate}
            error={errors.firstDueDate}
            required
          />
          <DateField
            label="Fecha de la última cuota"
            value={endDate}
            onValueChange={setEndDate}
            error={errors.endDate}
          />
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <TextField
            label="Número de cuotas"
            value={installments}
            inputMode="numeric"
            onChange={(event) => setInstallments(event.target.value)}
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
            onChange={(event) => setInstallmentAmount(event.target.value)}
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
            onChange={(event) => setTotal(event.target.value)}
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
                {interest ? formatMinor(interest.minor, currency) : '—'}
              </span>
              {interest ? (
                <span className="shrink-0 text-ui-12-strong text-text-secondary">
                  {interest.percent.toLocaleString('es-ES')} %
                </span>
              ) : null}
            </div>
            <div className="min-h-4 text-ui-11">
              <p
                className={
                  principalExceedsTotal ? 'text-status-danger-text' : 'text-text-secondary'
                }
              >
                {interestMessage}
              </p>
            </div>
          </div>
        </div>
        <SelectField
          label="Frecuencia"
          value={frequency}
          onValueChange={setFrequency}
          options={frequencyOptions}
        />
        {summaryText ? (
          <p className="text-ui-11 text-text-secondary" data-installment-summary>
            {summaryText}
          </p>
        ) : null}
        {showActions ? (
          <FormActions>
            <Button type="submit" loading={saving}>
              {plan ? 'Guardar cambios' : 'Crear plan'}
            </Button>
          </FormActions>
        ) : null}
      </Stack>
    </form>
  );

  return framed ? <Card padding="lg">{form}</Card> : form;
}
