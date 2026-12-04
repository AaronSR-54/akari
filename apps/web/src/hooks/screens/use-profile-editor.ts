'use client';

import { useCallback, useState } from 'react';
import { updateProfilePreferences } from '@akari/domain';
import { useData } from '../../components/providers';

type ProfileSeed = {
  displayName: string;
  primaryCurrency: string;
  primaryIncomeDay: number | null;
};

/** Borradores y guardado del perfil editable de Ajustes. */
export function useProfileEditor() {
  const { repositories } = useData();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [currency, setCurrency] = useState('EUR');
  const [incomeDay, setIncomeDay] = useState('');
  const [error, setError] = useState<string | undefined>();
  const [saving, setSaving] = useState(false);

  const start = useCallback((seed: ProfileSeed) => {
    setName(seed.displayName);
    setCurrency(seed.primaryCurrency);
    setIncomeDay(seed.primaryIncomeDay == null ? '' : String(seed.primaryIncomeDay));
    setError(undefined);
    setOpen(true);
  }, []);

  const close = useCallback(() => setOpen(false), []);

  const save = useCallback(async (): Promise<{ ok: true } | { ok: false; message: string }> => {
    setSaving(true);
    setError(undefined);
    try {
      await updateProfilePreferences(repositories, {
        displayName: name,
        primaryCurrency: currency,
        primaryIncomeDay: incomeDay.trim() === '' ? null : Number(incomeDay),
      });
      setOpen(false);
      return { ok: true };
    } catch (cause) {
      const message =
        cause instanceof Error ? cause.message : 'No se ha podido guardar el perfil.';
      setError(message);
      return { ok: false, message };
    } finally {
      setSaving(false);
    }
  }, [repositories, name, currency, incomeDay]);

  return {
    open,
    name,
    currency,
    incomeDay,
    error,
    saving,
    setName,
    setCurrency,
    setIncomeDay,
    start,
    close,
    save,
  };
}
