'use client';

import { autoRegisterPaymentsEnabled, type Account, type Recurrence } from '@akari/domain';
import {
  AmountField,
  Button,
  Card,
  DateField,
  FormActions,
  SlidingTabs,
  SelectField,
  Stack,
  TextField,
} from '@akari/ui';
import { useSettings } from '../../hooks';
import { frequencyOptions, movementCategoryOptions } from '../../lib/options';
import { useRecurrenceForm } from '../../hooks/forms/use-recurrence-form';
import { AccountSelect } from '../account-select';

export function RecurrenceForm({
  accounts,
  account,
  recurrence,
  formId = 'recurrence-form',
  showActions = true,
  framed = true,
  onSaved,
  onCancel,
  onSavingChange,
}: {
  accounts: Account[];
  /** Cuenta fija: se usa al crear desde una cuenta o al editar. */
  account?: Account;
  /** Recurrencia existente: activa el modo edición. */
  recurrence?: Recurrence;
  formId?: string;
  showActions?: boolean;
  framed?: boolean;
  onSaved?: () => void;
  onCancel?: () => void;
  onSavingChange?: (saving: boolean) => void;
}) {
  const settings = useSettings();
  const {
    accountId,
    type,
    amount,
    concept,
    category,
    frequency,
    nextDate,
    endDate,
    fixedAccount,
    currency,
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
  } = useRecurrenceForm({ accounts, account, recurrence, onSaved, onSavingChange });

  const form = (
    <form id={formId} onSubmit={submit} noValidate>
      <Stack gap={4}>
        <SlidingTabs
          ariaLabel="Tipo de movimiento"
          options={[
            { value: 'expense', label: 'Gasto' },
            { value: 'income', label: 'Ingreso' },
          ]}
          value={type}
          onChange={setType}
          size="lg"
        />
        {fixedAccount ? null : (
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
        <AmountField
          label="Importe"
          value={amount}
          currency={currency}
          onChange={(event) => setAmount(event.target.value)}
          placeholder="0,00"
          error={errors.amount}
          help={
            autoRegisterPaymentsEnabled(settings)
              ? 'El movimiento se registrará automáticamente al llegar la próxima fecha.'
              : 'El movimiento se registra desde el aviso cuando llega la próxima fecha.'
          }
          required
        />
        <TextField
          label="Concepto"
          value={concept}
          onChange={(event) => setConcept(event.target.value)}
          error={errors.concept}
          required
          autoComplete="off"
        />
        <div className="grid gap-4 md:grid-cols-2">
          <SelectField
            label="Categoría"
            value={category}
            onValueChange={setCategory}
            options={movementCategoryOptions}
          />
          <SelectField
            label="Frecuencia"
            value={frequency}
            onValueChange={setFrequency}
            options={frequencyOptions}
          />
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <DateField
            label="Próxima fecha"
            value={nextDate}
            onValueChange={setNextDate}
            error={errors.nextDate}
            help="Si es anterior a hoy, la recurrencia empieza en la primera ocurrencia desde hoy."
            required
          />
          <DateField
            label="Fecha de fin"
            value={endDate}
            onValueChange={setEndDate}
            error={errors.endDate}
            help="Opcional. Déjala vacía si no quieres limitarla."
          />
        </div>
        {showActions ? (
          <FormActions>
            <Button variant="tertiary" onClick={onCancel}>
              Cancelar
            </Button>
            <Button type="submit" loading={saving}>
              {editing ? 'Guardar cambios' : 'Crear recurrencia'}
            </Button>
          </FormActions>
        ) : null}
      </Stack>
    </form>
  );

  return framed ? <Card padding="lg">{form}</Card> : form;
}
