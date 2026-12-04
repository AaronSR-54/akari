'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import {
  deleteRecurrence,
  payRecurrence,
  setRecurrencePaused,
  updateRecurrence,
  type Recurrence,
} from '@akari/domain';
import { useToast } from '@akari/ui';
import { CURRENT_USER } from '../../lib/current-user';
import { errorMessage } from '../../lib/format';
import { useData } from '../../components/providers';

/** Estado y acciones de los diálogos del detalle de una recurrencia. */
export function useRecurrenceDetailActions({
  recurrence,
  today,
}: {
  recurrence: Recurrence | null | undefined;
  today: string;
}) {
  const { repositories } = useData();
  const router = useRouter();
  const { toast } = useToast();
  const [editing, setEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [dateOpen, setDateOpen] = useState(false);
  const [nextDate, setNextDate] = useState('');
  const [dateError, setDateError] = useState<string | undefined>();
  const [busy, setBusy] = useState(false);
  const [paying, setPaying] = useState(false);
  const [confirmRegister, setConfirmRegister] = useState(false);
  const [paymentDateMode, setPaymentDateMode] = useState<'today' | 'scheduled'>('today');

  const openRegister = () => {
    setPaymentDateMode('today');
    setConfirmRegister(true);
  };

  const register = async () => {
    if (!recurrence) return;
    setPaying(true);
    try {
      await payRecurrence(repositories, recurrence.id, {
        date: paymentDateMode === 'today' ? today : recurrence.nextDate,
        currentMemberName: CURRENT_USER.name,
      });
      setConfirmRegister(false);
      toast({ title: 'Pago registrado', tone: 'success' });
    } catch (error) {
      toast({
        title: 'No se ha podido registrar el pago',
        description: errorMessage(error, 'Inténtalo de nuevo.'),
        tone: 'error',
      });
    } finally {
      setPaying(false);
    }
  };

  const openDateModal = () => {
    if (!recurrence) return;
    setNextDate(recurrence.nextDate);
    setDateError(undefined);
    setDateOpen(true);
  };

  const togglePause = async () => {
    if (!recurrence) return;
    setBusy(true);
    try {
      await setRecurrencePaused(repositories, recurrence.id, !recurrence.paused);
      toast({
        title: recurrence.paused ? 'Recurrencia reanudada' : 'Recurrencia pausada',
        tone: 'success',
      });
    } catch (error) {
      toast({
        title: 'No se ha podido actualizar',
        description: errorMessage(error, 'Inténtalo de nuevo.'),
        tone: 'error',
      });
    } finally {
      setBusy(false);
    }
  };

  const saveDate = async () => {
    if (!recurrence) return;
    if (!nextDate) {
      setDateError('La fecha es obligatoria');
      return;
    }
    setBusy(true);
    setDateError(undefined);
    try {
      await updateRecurrence(repositories, recurrence.id, {
        type: recurrence.type,
        amountMinor: recurrence.amountMinor,
        concept: recurrence.concept,
        category: recurrence.category,
        frequency: recurrence.frequency,
        nextDate,
        endDate: recurrence.endDate ?? null,
      });
      toast({ title: 'Fecha actualizada', tone: 'success' });
      setDateOpen(false);
    } catch (error) {
      setDateError(errorMessage(error, 'No se ha podido cambiar la fecha'));
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!recurrence) return;
    setBusy(true);
    try {
      await deleteRecurrence(repositories, recurrence.id);
      toast({ title: 'Recurrencia finalizada', tone: 'success' });
      router.push('/pagos');
    } catch (error) {
      toast({
        title: 'No se ha podido finalizar',
        description: errorMessage(error, 'Inténtalo de nuevo.'),
        tone: 'error',
      });
      setBusy(false);
    }
  };

  return {
    editing,
    setEditing,
    confirmDelete,
    setConfirmDelete,
    dateOpen,
    setDateOpen,
    nextDate,
    setNextDate,
    dateError,
    busy,
    paying,
    confirmRegister,
    setConfirmRegister,
    paymentDateMode,
    setPaymentDateMode,
    openRegister,
    register,
    openDateModal,
    togglePause,
    saveDate,
    remove,
  };
}
