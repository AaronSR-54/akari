'use client';

import { useState, type FormEvent } from 'react';
import {
  createCategory,
  deleteCategory,
  updateCategoryColor,
  type Category,
  type CategoryColor,
} from '@akari/domain';
import { useToast } from '@akari/ui';
import { categoryUsage } from '../../lib/category-settings';
import { errorMessage } from '../../lib/format';
import { useCategoryBudgets, useCategories, useMovements } from '..';
import { useData } from '../../components/providers';

/** Estado y acciones del diálogo de categorías. */
export function useCategorySettings({ onClose }: { onClose: () => void }) {
  const { repositories } = useData();
  const { toast } = useToast();
  const categories = useCategories();
  const movements = useMovements();
  const budgetData = useCategoryBudgets();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState('');
  const [color, setColor] = useState<CategoryColor>('amber');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [reassignTo, setReassignTo] = useState('');

  const selected = categories?.find((category) => category.id === selectedId) ?? categories?.[0];

  const close = () => {
    setCreating(false);
    setConfirming(false);
    setName('');
    setError(null);
    onClose();
  };

  const select = (category: Category) => {
    setSelectedId(category.id);
    setCreating(false);
    setConfirming(false);
    setReassignTo('');
  };

  const startCreate = () => {
    setCreating(true);
    setConfirming(false);
    setName('');
    setError(null);
  };

  const add = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    if (!name.trim()) {
      setError('Escribe un nombre para la categoría');
      return;
    }
    setSaving(true);
    try {
      const created = await createCategory(repositories, { name, color });
      setSelectedId(created.id);
      setName('');
      setCreating(false);
      toast({ title: `Categoría ${created.name} creada`, tone: 'success' });
    } catch (caught) {
      setError(errorMessage(caught, 'No se ha podido crear la categoría'));
    } finally {
      setSaving(false);
    }
  };

  const recolor = async (category: Category, nextColor: CategoryColor) => {
    setBusy(true);
    try {
      await updateCategoryColor(repositories, category.id, nextColor);
    } catch {
      toast({ title: 'No se ha podido cambiar el color', tone: 'error' });
    } finally {
      setBusy(false);
    }
  };

  const remove = async (category: Category) => {
    setBusy(true);
    try {
      await deleteCategory(repositories, category.id, reassignTo || undefined);
      setConfirming(false);
      setReassignTo('');
      setSelectedId(null);
      toast({ title: `Categoría ${category.name} eliminada`, tone: 'success' });
    } catch (caught) {
      toast({
        title: 'No se ha podido eliminar',
        description: errorMessage(caught, 'Revisa la categoría de destino'),
        tone: 'error',
      });
    } finally {
      setBusy(false);
    }
  };

  const usage = selected
    ? categoryUsage(selected, movements ?? [], budgetData?.budgets ?? [])
    : { movements: 0, budgets: 0 };
  const inUse = usage.movements + usage.budgets > 0;
  const targetOptions = (categories ?? [])
    .filter((category) => category.id !== selected?.id)
    .map((category) => ({ value: category.id, label: category.name }));

  return {
    categories,
    selected,
    creating,
    setCreating,
    error,
    setError,
    name,
    setName,
    color,
    setColor,
    saving,
    busy,
    confirming,
    setConfirming,
    reassignTo,
    setReassignTo,
    usage,
    inUse,
    targetOptions,
    close,
    select,
    startCreate,
    add,
    recolor,
    remove,
  };
}
