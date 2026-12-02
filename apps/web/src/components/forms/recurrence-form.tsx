'use client';

import { useState } from 'react';
import {
  autoRegisterPaymentsEnabled,
  createRecurrence,
  decimalString,
  money,
  parseAmountToMinor,
  updateRecurrence,
  type Account,
  type Frequency,
  type MovementType,
  type Recurrence,
} from '@akari/domain';
import {
  AmountField,
  Button,
  Card,
  DateField,
  SegmentedControl,
  SelectField,
  Stack,
  TextField,
  useToast,
} from '@akari/ui';
import { useData } from '../providers';
import { useSettings } from '../hooks';
import { frequencyOptions, movementCategoryOptions } from '../../lib/options';
import { appNow, appTodayKey } from '../../lib/clock';
import { errorMessage } from '../../lib/format';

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
  const { repositories } = useData();
  const settings = useSettings();
  const { toast } = useToast();
  const editing = Boolean(recurrence);
  const fixedAccount = recurrence
    ? accounts.find((candidate) => candidate.id === recurrence.accountId) ?? account
    : account;
  const [accountId, setAccountId] = useState(
    recurrence?.accountId ?? account?.id ?? accounts[0]?.id ?? '',
  );
  const [type, setType] = useState<MovementType>(recurrence?.type ?? 'expense');
  const [amount, setAmount] = useState(
    recurrence
      ? decimalString(money(recurrence.amountMinor, recurrence.currency)).replace('.', ',')
      : '',
  );
  const [concept, setConcept] = useState(recurrence?.concept ?? '');
  const [category, setCategory] = useState(recurrence?.category ?? 'Suscripciones');
  const [frequency, setFrequency] = useState<Frequency>(recurrence?.frequency ?? 'monthly');
  const [nextDate, setNextDate] = useState(recurrence?.nextDate ?? appTodayKey());
  const [endDate, setEndDate] = useState(recurrence?.endDate ?? '');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const selectedAccount = fixedAccount ?? accounts.find((candidate) => candidate.id === accountId);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const nextErrors: Record<string, string> = {};
    if (!selectedAccount) nextErrors.accountId = 'Selecciona una cuenta';
    const amountMinor = parseAmountToMinor(
      amount,
      selectedAccount?.currency ?? 'EUR',
    );
    if (amountMinor === null || amountMinor <= 0) {
      nextErrors.amount = 'El importe debe ser mayor que cero';
    }
    if (!concept.trim()) nextErrors.concept = 'El concepto es obligatorio';
    if (!nextDate) nextErrors.nextDate = 'La próxima fecha es obligatoria';
    if (endDate && nextDate && endDate < nextDate) {
      nextErrors.endDate = 'La fecha de fin no puede ser anterior a la próxima fecha';
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSaving(true);
    onSavingChange?.(true);
    try {
      if (recurrence) {
        await updateRecurrence(repositories, recurrence.id, {
          type,
          amountMinor: amountMinor!,
          concept,
          category,
          frequency,
          nextDate,
          endDate: endDate || null,
        });
        toast({ title: 'Recurrencia actualizada', tone: 'success' });
      } else {
        await createRecurrence(repositories, {
          accountId: selectedAccount!.id,
          type,
          amountMinor: amountMinor!,
          concept,
          category,
          frequency,
          nextDate,
          endDate: endDate || null,
        }, { today: appNow() });
        toast({ title: 'Recurrencia creada', tone: 'success' });
      }
      onSaved?.();
    } catch (error) {
      toast({
        title: 'Revisa los datos',
        description: errorMessage(
          error,
          editing ? 'No se ha podido actualizar la recurrencia' : 'No se ha podido crear la recurrencia',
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
        <SegmentedControl
          ariaLabel="Tipo de movimiento"
          options={[
            { value: 'expense', label: 'Gasto' },
            { value: 'income', label: 'Ingreso' },
          ]}
          value={type}
          onChange={setType}
          size="lg"
          fill
        />
        {fixedAccount ? null : (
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
        <AmountField
          label="Importe"
          value={amount}
          currency={selectedAccount?.currency ?? 'EUR'}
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
            onValueChange={(value) => setFrequency(value as Frequency)}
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
          <div className="flex flex-wrap justify-end gap-2 pt-2">
            <Button variant="tertiary" onClick={onCancel}>
              Cancelar
            </Button>
            <Button type="submit" loading={saving}>
              {editing ? 'Guardar cambios' : 'Crear recurrencia'}
            </Button>
          </div>
        ) : null}
      </Stack>
    </form>
  );

  return framed ? <Card padding="lg">{form}</Card> : form;
}
