'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { deleteMovement, type Movement } from '@akari/domain';
import { useToast } from '@akari/ui';
import { errorMessage } from '../../lib/format';
import { useData } from '../../components/providers';

/** Edición, borrado y deshacer del detalle de un movimiento. */
export function useMovementDetailActions(movement: Movement | null | undefined) {
  const { repositories } = useData();
  const router = useRouter();
  const { toast } = useToast();
  const [editing, setEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busy, setBusy] = useState(false);

  const remove = async () => {
    if (!movement) return;
    setBusy(true);
    try {
      await deleteMovement(repositories, movement.id);
      toast({
        title: 'Movimiento eliminado',
        tone: 'success',
        actionLabel: 'Deshacer',
        onAction: () => {
          void repositories.movements.put(movement);
        },
      });
      router.push('/movimientos');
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

  return { editing, setEditing, confirmDelete, setConfirmDelete, busy, remove };
}
