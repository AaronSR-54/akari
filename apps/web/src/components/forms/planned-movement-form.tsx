'use client';

import type { Account, PlannedMovement } from '@akari/domain';
import {
  AmountField,
  Button,
  Card,
  DateField,
  SlidingTabs,
  SelectField,
  Stack,
  TextField,
} from '@akari/ui';
import { movementCategoryOptions } from '../../lib/options';
import { usePlannedMovementForm } from '../../hooks/forms/use-planned-movement-form';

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
  const {
    accountId,
    type,
    amount,
    concept,
    category,
    date,
    note,
    selectedAccount,
    editing,
    errors,
    saving,
    confirmDelete,
    setAccountId,
    setType,
    setAmount,
    setConcept,
    setCategory,
    setDate,
    setNote,
    submit,
    remove,
  } = usePlannedMovementForm({ accounts, planned, defaultDate, onSaved, onSavingChange });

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
