'use client';

import { useState, type FormEvent } from 'react';
import {
  recordMovement,
  updateMovement,
  type Account,
  type Movement,
  type MovementType,
} from '@akari/domain';
import { useToast } from '@akari/ui';
import { appNow, appTodayKey } from '../../lib/clock';
import { CURRENT_USER } from '../../lib/current-user';
import { errorMessage } from '../../lib/format';
import {
  initialMovementFormValues,
  movementMemberForAccount,
  movementPayload,
  selectMovementAccount,
  validateMovementForm,
  type MovementFormValues,
} from '../../lib/movement-form';
import { useData } from '../../components/providers';
import { useCategories } from '../data/categories';

export function useMovementForm({
  accounts,
  movement,
  defaultAccountId,
  defaultType = 'expense',
  onSaved,
  onSavingChange,
}: {
  accounts: Account[];
  movement?: Movement;
  defaultAccountId?: string;
  defaultType?: MovementType;
  onSaved?: () => void;
  onSavingChange?: (saving: boolean) => void;
}) {
  const { repositories } = useData();
  const { toast } = useToast();
  const catalog = useCategories();
  const [values, setValues] = useState<MovementFormValues>(() =>
    initialMovementFormValues({
      accounts,
      movement,
      defaultAccountId,
      defaultType,
      today: appTodayKey(),
      currentUserName: CURRENT_USER.name,
    }),
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const account = selectMovementAccount(accounts, values.accountId);
  const members = account?.members ?? [];
  const currency = account?.currency ?? 'EUR';

  const update = (patch: Partial<MovementFormValues>) =>
    setValues((current) => ({ ...current, ...patch }));

  const setType = (type: MovementType) => update({ type });
  const setAmount = (amount: string) => update({ amount });
  const setDate = (date: string) => update({ date });
  const setConcept = (concept: string) => update({ concept });
  const setCategory = (category: string) => update({ category });
  const setNote = (note: string) => update({ note });
  const setRepeat = (repeat: boolean) => update({ repeat });
  const setMemberId = (memberId: string) => update({ memberId });
  const setFrequency = (frequency: string) =>
    update({ frequency: frequency as MovementFormValues['frequency'] });

  const changeAccount = (accountId: string) =>
    setValues((current) => ({
      ...current,
      accountId,
      memberId: movementMemberForAccount({
        accounts,
        movement,
        accountId,
        currentUserName: CURRENT_USER.name,
      }),
    }));

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors = validateMovementForm({ values, members, currency });
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSaving(true);
    onSavingChange?.(true);
    try {
      const payload = movementPayload({ values, members, currency });
      if (movement) {
        await updateMovement(repositories, movement.id, payload);
      } else {
        await recordMovement(
          repositories,
          {
            ...payload,
            repeat: values.repeat ? { frequency: values.frequency } : null,
          },
          { today: appNow() },
        );
      }
      toast({
        title: movement ? 'Movimiento actualizado' : 'Movimiento guardado',
        tone: 'success',
      });
      onSaved?.();
    } catch (error) {
      toast({
        title: 'Revisa los datos',
        description: errorMessage(error, 'No se ha podido guardar el movimiento'),
        tone: 'error',
      });
    } finally {
      setSaving(false);
      onSavingChange?.(false);
    }
  };

  return {
    ...values,
    account,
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
  };
}
