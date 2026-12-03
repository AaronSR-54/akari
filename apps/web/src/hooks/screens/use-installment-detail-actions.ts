'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import {
  deleteInstallmentPlan,
  finishInstallmentPlan,
  registerInstallment,
  reopenInstallmentPlan,
  updateInstallmentPlanFirstDueDate,
} from '@akari/domain';
import { useToast } from '@akari/ui';
import { errorMessage } from '../../lib/format';
import { useData } from '../../components/providers';

/** Estado y acciones de los diálogos del detalle de un pago a plazos. */
export function useInstallmentDetailActions({ planId, today }: { planId: string; today: string }) {
  const { repositories } = useData();
  const router = useRouter();
  const { toast } = useToast();
  const [busy, setBusy] = useState(false);
  const [paying, setPaying] = useState(false);
  const [confirmRegister, setConfirmRegister] = useState(false);
  const [paymentDateMode, setPaymentDateMode] = useState<'today' | 'scheduled'>('today');
  const [editing, setEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleteText, setDeleteText] = useState('');
  const [finalizeOpen, setFinalizeOpen] = useState(false);
  const [dateOpen, setDateOpen] = useState(false);
  const [firstDueDate, setFirstDueDate] = useState('');
  const [dateError, setDateError] = useState<string | undefined>();

  const openRegister = () => {
    setPaymentDateMode('today');
    setConfirmRegister(true);
  };

  const register = async (scheduledDate: string) => {
    setPaying(true);
    try {
      await registerInstallment(repositories, planId, {
        date: paymentDateMode === 'today' ? today : scheduledDate,
      });
      setConfirmRegister(false);
      toast({ title: 'Cuota registrada', tone: 'success' });
    } catch (error) {
      toast({
        title: 'No se ha podido registrar la cuota',
        description: errorMessage(error, 'Inténtalo de nuevo.'),
        tone: 'error',
      });
    } finally {
      setPaying(false);
    }
  };

  const openDateModal = (currentDate: string) => {
    setFirstDueDate(currentDate);
    setDateError(undefined);
    setDateOpen(true);
  };

  const saveDate = async () => {
    if (!firstDueDate) {
      setDateError('La fecha es obligatoria');
      return;
    }
    setBusy(true);
    setDateError(undefined);
    try {
      await updateInstallmentPlanFirstDueDate(repositories, planId, firstDueDate);
      toast({ title: 'Fecha actualizada', tone: 'success' });
      setDateOpen(false);
    } catch (error) {
      setDateError(errorMessage(error, 'No se ha podido cambiar la fecha'));
    } finally {
      setBusy(false);
    }
  };

  const finish = async () => {
    setBusy(true);
    try {
      await finishInstallmentPlan(repositories, planId, today);
      toast({ title: 'Plan finalizado', tone: 'success' });
      setFinalizeOpen(false);
    } catch (error) {
      toast({
        title: 'No se ha podido finalizar',
        description: errorMessage(error, 'Inténtalo de nuevo.'),
        tone: 'error',
      });
    } finally {
      setBusy(false);
    }
  };

  const reopen = async () => {
    setBusy(true);
    try {
      await reopenInstallmentPlan(repositories, planId);
      toast({ title: 'Plan reactivado', tone: 'success' });
    } catch (error) {
      toast({
        title: 'No se ha podido reactivar',
        description: errorMessage(error, 'Inténtalo de nuevo.'),
        tone: 'error',
      });
    } finally {
      setBusy(false);
    }
  };

  const openDelete = () => {
    setDeleteText('');
    setConfirmDelete(true);
  };

  const remove = async () => {
    setBusy(true);
    try {
      await deleteInstallmentPlan(repositories, planId);
      toast({ title: 'Plan eliminado', tone: 'success' });
      router.push('/pagos');
    } catch (error) {
      toast({
        title: 'No se ha podido eliminar',
        description: errorMessage(error, 'Inténtalo de nuevo.'),
        tone: 'error',
      });
      setBusy(false);
    }
  };

  return {
    busy,
    paying,
    confirmRegister,
    setConfirmRegister,
    paymentDateMode,
    setPaymentDateMode,
    editing,
    setEditing,
    confirmDelete,
    setConfirmDelete,
    deleteText,
    setDeleteText,
    finalizeOpen,
    setFinalizeOpen,
    dateOpen,
    setDateOpen,
    firstDueDate,
    setFirstDueDate,
    dateError,
    openRegister,
    register,
    openDateModal,
    saveDate,
    finish,
    reopen,
    openDelete,
    remove,
  };
}
