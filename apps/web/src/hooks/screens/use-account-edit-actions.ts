'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { deleteAccount } from '@akari/domain';
import { useToast } from '@akari/ui';
import { errorMessage } from '../../lib/format';
import { useData } from '../../components/providers';

/** Estado y acciones de edición y borrado de una cuenta en su detalle. */
export function useAccountEditActions({ accountId }: { accountId: string }) {
  const { repositories } = useData();
  const router = useRouter();
  const { toast } = useToast();
  const [editing, setEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busy, setBusy] = useState(false);

  const openDelete = () => {
    setEditing(false);
    setConfirmDelete(true);
  };

  const remove = async () => {
    setBusy(true);
    try {
      await deleteAccount(repositories, accountId);
      toast({ title: 'Cuenta eliminada', tone: 'success' });
      router.push('/');
    } catch (error) {
      toast({
        title: 'No se ha podido eliminar',
        description: errorMessage(error, 'Inténtalo de nuevo.'),
        tone: 'error',
      });
      setBusy(false);
      setConfirmDelete(false);
    }
  };

  return { editing, setEditing, confirmDelete, setConfirmDelete, busy, openDelete, remove };
}
