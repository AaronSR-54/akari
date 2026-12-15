'use client';

import { useState, type FormEvent } from 'react';
import {
  createPlannedMovement,
  deletePlannedMovement,
  updatePlannedMovement,
  type Account,
  type MovementType,
  type PlannedMovement,
} from '@akari/domain';
import { useToast } from '@akari/ui';
import { useData } from '../../components/providers';
import { appTodayKey } from '../../lib/clock';
import { errorMessage } from '../../lib/format';
import {
  initialPlannedMovementFormValues,
  plannedMovementPayload,
  selectPlannedMovementAccount,
  validatePlannedMovementForm,
  type PlannedMovementFormValues,
} from '../../lib/planned-movement-form';

export function usePlannedMovementForm({
  accounts,
  planned,
  defaultDate,
  onSaved,
  onSavingChange,
}: {
  accounts: Account[];
  planned?: PlannedMovement;
  defaultDate?: string;
  onSaved?: () => void;
  onSavingChange?: (saving: boolean) => void;
}) {
  const { repositories } = useData();
  const { toast } = useToast();
  const [values, setValues] = useState<PlannedMovementFormValues>(() =>
    initialPlannedMovementFormValues({
      accounts,
      planned,
      defaultDate,
      today: appTodayKey(),
    }),
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const selectedAccount = selectPlannedMovementAccount(accounts, values.accountId);
  const editing = Boolean(planned);

  const update = (patch: Partial<PlannedMovementFormValues>) =>
    setValues((current) => ({ ...current, ...patch }));

  const setAccountId = (accountId: string) => update({ accountId });
  const setType = (type: MovementType) => update({ type });
  const setAmount = (amount: string) => update({ amount });
  const setConcept = (concept: string) => update({ concept });
  const setCategory = (category: string) => update({ category });
  const setDate = (date: string) => update({ date });
  const setNote = (note: string) => update({ note });

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors = validatePlannedMovementForm({ values, account: selectedAccount });
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSaving(true);
    onSavingChange?.(true);
    try {
      const input = plannedMovementPayload({ values, account: selectedAccount });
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

  return {
    ...values,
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
  };
}
