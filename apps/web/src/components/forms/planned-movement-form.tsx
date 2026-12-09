'use client';

import { useState } from 'react';
import {
  createPlannedMovement,
  decimalString,
  deletePlannedMovement,
  money,
  parseAmountToMinor,
  updatePlannedMovement,
  type Account,
  type MovementType,
  type PlannedMovement,
} from '@akari/domain';
import {
  AmountField,
  Button,
  Card,
  DateField,
  SlidingTabs,
  SelectField,
  Stack,
  TextField,
  useToast,
} from '@akari/ui';
import { useData } from '../providers';
import { movementCategoryOptions } from '../../lib/options';
import { appTodayKey } from '../../lib/clock';
import { errorMessage } from '../../lib/format';

export function PlannedMovementForm({
  accounts,
  planned,
  defaultDate,
  settled = false,
  formId = 'planned-form',
  showActions = true,
  framed = true,
  onSaved,
  onCancel,
  onSavingChange,
}: {
  accounts: Account[];
  planned?: PlannedMovement;
  defaultDate?: string;
  settled?: boolean;
  formId?: string;
  showActions?: boolean;
  framed?: boolean;
  onSaved?: () => void;
  onCancel?: () => void;
  onSavingChange?: (saving: boolean) => void;
}) {
  const { repositories } = useData();
  const { toast } = useToast();
  const editing = Boolean(planned);
  const [accountId, setAccountId] = useState(planned?.accountId ?? accounts[0]?.id ?? '');
  const [type, setType] = useState<MovementType>(planned?.type ?? 'expense');
  const [amount, setAmount] = useState(
    planned
      ? decimalString(money(planned.amountMinor, planned.currency)).replace('.', ',')
      : '',
  );
  const [concept, setConcept] = useState(planned?.concept ?? '');
  const [category, setCategory] = useState(planned?.category ?? 'Ocio');
  const [date, setDate] = useState(planned?.date ?? defaultDate ?? appTodayKey());
  const [note, setNote] = useState(planned?.note ?? '');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const selectedAccount = accounts.find((candidate) => candidate.id === accountId);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const nextErrors: Record<string, string> = {};
    if (!selectedAccount) nextErrors.accountId = 'Selecciona una cuenta';
    const amountMinor = parseAmountToMinor(amount, selectedAccount?.currency ?? 'EUR');
    if (amountMinor === null || amountMinor <= 0) {
      nextErrors.amount = 'El importe debe ser mayor que cero';
    }
    if (!concept.trim()) nextErrors.concept = 'El concepto es obligatorio';
    if (!date) nextErrors.date = 'La fecha es obligatoria';
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSaving(true);
    onSavingChange?.(true);
    try {
      const input = {
        accountId: selectedAccount!.id,
        type,
        amountMinor: amountMinor!,
        date,
        concept,
        category,
        note: note.trim() || undefined,
      };
      if (planned) {
        await updatePlannedMovement(repositories, planned.id, input);
        toast({ title: 'Partida actualizada', tone: 'success' });
      } else {
        await createPlannedMovement(repositories, input);
        toast({ title: 'Partida creada', tone: 'success' });
      }
      onSaved?.();
    } catch (error) {
      toast({
        title: 'Revisa los datos',
        description: errorMessage(
          error,
          editing ? 'No se ha podido actualizar la partida' : 'No se ha podido crear la partida',
        ),
        tone: 'error',
      });
    } finally {
      setSaving(false);
      onSavingChange?.(false);
    }
  };

  const remove = async () => {
    if (!planned) return;
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }
    setSaving(true);
    onSavingChange?.(true);
    try {
      await deletePlannedMovement(repositories, planned.id);
      toast({ title: 'Partida eliminada', tone: 'success' });
      onSaved?.();
    } catch (error) {
      toast({
        title: 'No se ha podido eliminar',
        description: errorMessage(error, 'Inténtalo de nuevo.'),
        tone: 'error',
      });
    } finally {
      setSaving(false);
      onSavingChange?.(false);
      setConfirmDelete(false);
    }
  };

  const form = (
    <form id={formId} onSubmit={submit} noValidate>
      <Stack gap={4}>
        <SlidingTabs
          ariaLabel="Tipo de partida"
          options={[
            { value: 'expense', label: 'Gasto' },
            { value: 'income', label: 'Ingreso' },
          ]}
          value={type}
          onChange={setType}
          size="lg"
          className="w-full"
        />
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
        <AmountField
          label="Importe"
          value={amount}
          currency={selectedAccount?.currency ?? 'EUR'}
          onChange={(event) => setAmount(event.target.value)}
          placeholder="0,00"
          error={errors.amount}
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
          <DateField
            label="Fecha prevista"
            value={date}
            onValueChange={setDate}
            error={errors.date}
            required
          />
        </div>
        <TextField
          label="Nota"
          value={note}
          onChange={(event) => setNote(event.target.value)}
          help="Opcional. Se copia al movimiento cuando marques la partida."
          autoComplete="off"
        />
        {editing && !settled ? (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border-subtle pt-3">
            <p className="text-ui-10 text-text-secondary">
              {confirmDelete ? 'Pulsa otra vez para confirmar.' : 'Esta partida todavía no tiene movimiento.'}
            </p>
            <Button
              variant="tertiary"
              size="sm"
              onClick={remove}
              disabled={saving}
              aria-label={confirmDelete ? 'Confirmar eliminación de la partida' : 'Eliminar partida'}
            >
              {confirmDelete ? 'Confirmar eliminación' : 'Eliminar partida'}
            </Button>
          </div>
        ) : null}
        {editing && settled ? (
          <p className="text-ui-10 text-text-secondary">
            Esta partida ya tiene un movimiento. Desmárcala en el planificador para poder eliminarla.
          </p>
        ) : null}
        {showActions ? (
          <div className="flex flex-wrap justify-end gap-2 pt-2">
            <Button variant="tertiary" onClick={onCancel}>
              Cancelar
            </Button>
            <Button type="submit" loading={saving}>
              {editing ? 'Guardar cambios' : 'Añadir partida'}
            </Button>
          </div>
        ) : null}
      </Stack>
    </form>
  );

  return framed ? <Card padding="lg">{form}</Card> : form;
}
