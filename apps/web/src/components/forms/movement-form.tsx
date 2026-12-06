'use client';

import { useRouter } from 'next/navigation';
import type { Account, Movement, MovementType } from '@akari/domain';
import {
  AmountField,
  CategoryDot,
  Button,
  Card,
  DateField,
  FormActions,
  SlidingTabs,
  SelectField,
  Stack,
  Switch,
  TextField,
  TextareaField,
} from '@akari/ui';
import { frequencyOptions } from '../../lib/options';
import { movementCategoryChoices } from '../../lib/movement-form';
import { useMovementForm } from '../../hooks/forms/use-movement-form';
import { AccountSelect } from '../account-select';

export function MovementForm({
  accounts,
  movement,
  defaultAccountId,
  defaultType = 'expense',
  formId = 'movement-form',
  showActions = true,
  framed = true,
  readOnly = false,
  onSaved,
  onCancel,
  onSavingChange,
}: {
  accounts: Account[];
  movement?: Movement;
  defaultAccountId?: string;
  defaultType?: MovementType;
  formId?: string;
  showActions?: boolean;
  framed?: boolean;
  readOnly?: boolean;
  onSaved?: () => void;
  onCancel?: () => void;
  onSavingChange?: (saving: boolean) => void;
}) {
  const router = useRouter();
  const handleSaved = onSaved ?? (() => router.push('/movimientos'));
  const {
    type,
    accountId,
    memberId,
    amount,
    date,
    concept,
    category,
    note,
    repeat,
    frequency,
    members,
    currency,
    catalog,
    errors,
    saving,
    setType,
    setAmount,
    setDate,
    setConcept,
    setCategory,
    setNote,
    setRepeat,
    setMemberId,
    setFrequency,
    changeAccount,
    submit,
  } = useMovementForm({
    accounts,
    movement,
    defaultAccountId,
    defaultType,
    onSaved: handleSaved,
    onSavingChange,
  });

  if (accounts.length === 0) {
    return null;
  }

  const categoryOptions = movementCategoryChoices({
    catalog,
    currentCategory: category,
  }).map((option) => ({
    value: option.value,
    label: option.label,
    icon: option.color ? <CategoryDot color={option.color} /> : undefined,
  }));

  const content = (
    <form
      id={formId}
      onSubmit={readOnly ? (event) => event.preventDefault() : submit}
      noValidate
      data-readonly={readOnly || undefined}
    >
      <Stack gap={4}>
        <SlidingTabs
          ariaLabel="Tipo de movimiento"
          options={[
            { value: 'expense', label: 'Gasto' },
            { value: 'income', label: 'Ingreso' },
          ]}
          value={type}
          onChange={setType}
          disabled={readOnly}
        />
        <AmountField
          label="Importe"
          value={amount}
          currency={currency}
          onChange={(event) => setAmount(event.target.value)}
          placeholder="0,00"
          error={errors.amount}
          help={type === 'expense' ? 'Se restará del saldo de la cuenta.' : 'Se sumará al saldo de la cuenta.'}
          required
          disabled={readOnly}
        />
        <AccountSelect
          ariaLabel="Cuenta"
          label="Cuenta"
          value={accountId}
          onChange={changeAccount}
          accounts={accounts}
          emptyLabel="Selecciona una cuenta"
          allowEmpty={false}
          showIcon
          variant="field"
          error={errors.accountId}
          required
          disabled={readOnly}
        />
        {members.length > 0 ? (
          <SelectField
            label="Registrado por"
            value={memberId ?? ''}
            onValueChange={setMemberId}
            options={members.map((member) => ({ value: member.id, label: member.name }))}
            error={errors.memberId}
            required
            disabled={readOnly}
          />
        ) : null}
        <TextField
          label="Concepto"
          value={concept}
          onChange={(event) => setConcept(event.target.value)}
          error={errors.concept}
          required
          disabled={readOnly}
        />
        <div className="grid gap-4 md:grid-cols-2">
          <DateField
            label="Fecha"
            value={date}
            onValueChange={setDate}
            required
            disabled={readOnly}
          />
          <SelectField
            label="Categoría"
            value={category}
            onValueChange={setCategory}
            options={categoryOptions}
            disabled={readOnly}
          />
        </div>
        <TextareaField
          label="Nota"
          value={note}
          onChange={(event) => setNote(event.target.value)}
          help="Opcional. No se muestra en las listas."
          disabled={readOnly}
        />
        {movement ? null : (
          <>
            <Switch
              checked={repeat}
              onChange={setRepeat}
              label="Repetir este movimiento"
              help="Crea una suscripción o un ingreso periódico."
              disabled={readOnly}
            />
            {repeat ? (
              <SelectField
                label="Frecuencia"
                value={frequency}
                onValueChange={setFrequency}
                options={frequencyOptions}
                disabled={readOnly}
              />
            ) : null}
          </>
        )}
        {showActions ? (
          <FormActions>
            <Button variant="tertiary" onClick={onCancel ?? (() => router.back())}>
              Cancelar
            </Button>
            <Button type="submit" loading={saving}>
              {movement ? 'Guardar cambios' : 'Guardar movimiento'}
            </Button>
          </FormActions>
        ) : null}
      </Stack>
    </form>
  );

  return framed ? <Card padding="lg">{content}</Card> : content;
}
