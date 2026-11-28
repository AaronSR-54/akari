'use client';

import { useState } from 'react';
import {
  createCategory,
  deleteCategory,
  updateCategoryColor,
  type Category,
  type CategoryColor,
} from '@akari/domain';
import {
  Button,
  categoryPalette,
  cn,
  IconTrash,
  Modal,
  SelectField,
  TextField,
  useToast,
} from '@akari/ui';
import { errorMessage } from '../lib/format';
import { useCategories, useCategoryBudgets, useMovements } from './hooks';
import { useData } from './providers';

function colorVar(color: string): string {
  const entry = categoryPalette.find((candidate) => candidate.value === color);
  return `var(${entry?.cssVar ?? '--color-chart-1'})`;
}

function Palette({
  value,
  onChange,
  label,
}: {
  value: CategoryColor;
  onChange: (color: CategoryColor) => void;
  label: string;
}) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap items-center gap-1.5">
      {categoryPalette.map((entry) => (
        <button
          key={entry.value}
          type="button"
          onClick={() => onChange(entry.value)}
          aria-label={`Color ${entry.label}`}
          aria-pressed={value === entry.value}
          className={cn(
            'h-7 w-7 rounded-full border-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring',
            value === entry.value
              ? 'border-text-primary'
              : 'border-transparent hover:border-border-strong',
          )}
        >
          <span
            aria-hidden="true"
            className="block h-full w-full rounded-full"
            style={{ backgroundColor: `var(${entry.cssVar})` }}
          />
        </button>
      ))}
    </div>
  );
}

function usageLabel(movements: number, budgets: number): string {
  const parts = [
    movements > 0 ? (movements === 1 ? '1 movimiento' : `${movements} movimientos`) : null,
    budgets > 0 ? (budgets === 1 ? '1 límite' : `${budgets} límites`) : null,
  ].filter((part): part is string => part !== null);
  return parts.length > 0 ? parts.join(' · ') : 'Sin movimientos ni límites';
}

export function CategorySettingsDialog({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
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

  const usageFor = (category: Category) => {
    const key = category.name.trim().toLocaleLowerCase('es');
    return {
      movements:
        movements?.filter((movement) => movement.category.trim().toLocaleLowerCase('es') === key)
          .length ?? 0,
      budgets:
        budgetData?.budgets.filter(
          (budget) => budget.category.trim().toLocaleLowerCase('es') === key,
        ).length ?? 0,
    };
  };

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

  const add = async (event: React.FormEvent) => {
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

  const usage = selected ? usageFor(selected) : { movements: 0, budgets: 0 };
  const inUse = usage.movements + usage.budgets > 0;
  const targetOptions = (categories ?? [])
    .filter((category) => category.id !== selected?.id)
    .map((category) => ({ value: category.id, label: category.name }));

  return (
    <Modal
      open={open}
      onClose={close}
      title="Categorías"
      width="wide"
    >
      <div className="grid gap-5 pb-14 sm:grid-cols-[minmax(0,185px)_minmax(0,1fr)]">
        <nav aria-label="Categorías" className="flex flex-col gap-2">
          <ul className="flex flex-col gap-0.5">
            {(categories ?? []).map((category) => {
              const active = !creating && selected?.id === category.id;
              return (
                <li key={category.id}>
                  <button
                    type="button"
                    onClick={() => select(category)}
                    aria-pressed={active}
                    className={cn(
                      'flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-ui-12 transition-colors duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring',
                      active
                        ? 'bg-surface-sunken text-text-primary'
                        : 'text-text-secondary hover:bg-surface-sunken hover:text-text-primary',
                    )}
                  >
                    <span
                      aria-hidden="true"
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: colorVar(category.color) }}
                    />
                    <span className="truncate">{category.name}</span>
                  </button>
                </li>
              );
            })}
          </ul>
          <Button variant="tertiary" size="sm" onClick={startCreate} className="self-start">
            + Nueva categoría
          </Button>
        </nav>

        <div className="flex flex-col justify-center self-center rounded-lg border border-border-subtle p-5">
          {creating ? (
            <form onSubmit={add} className="flex w-full flex-col gap-4">
              <TextField
                label="Nombre"
                value={name}
                onChange={(event) => {
                  setName(event.target.value);
                  setError(null);
                }}
                error={error ?? undefined}
                placeholder="Mascotas"
                maxLength={40}
                autoFocus
              />
              <div className="flex flex-col gap-2">
                <span className="text-ui-10 text-text-secondary">Color en el anillo</span>
                <Palette value={color} onChange={setColor} label="Color de la nueva categoría" />
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Button type="submit" size="sm" loading={saving}>
                  Añadir
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setCreating(false);
                    setError(null);
                  }}
                  disabled={saving}
                >
                  Cancelar
                </Button>
              </div>
            </form>
          ) : selected ? (
            <div className="relative flex w-full flex-col items-center gap-4 text-center">
              <button
                type="button"
                onClick={() => setConfirming(true)}
                disabled={busy || (categories?.length ?? 0) <= 1}
                aria-label={`Eliminar ${selected.name}`}
                title={`Eliminar ${selected.name}`}
                className="absolute right-0 top-0 flex h-8 w-8 items-center justify-center rounded-full text-text-secondary transition-colors duration-fast hover:bg-surface-sunken hover:text-status-danger-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:text-text-disabled"
              >
                <IconTrash size={18} />
              </button>

              <span
                aria-hidden="true"
                className="h-10 w-10 rounded-full"
                style={{ backgroundColor: colorVar(selected.color) }}
              />
              <div className="min-w-0">
                <p className="truncate text-ui-15-strong text-text-primary">{selected.name}</p>
                <p className="pt-0.5 text-ui-10 text-text-secondary">
                  {usageLabel(usage.movements, usage.budgets)}
                </p>
              </div>

              <div className="flex flex-col items-center gap-2">
                <span className="text-ui-10 text-text-secondary">Color en el anillo</span>
                <Palette
                  value={selected.color}
                  onChange={(next) => void recolor(selected, next)}
                  label={`Color de ${selected.name}`}
                />
              </div>

              {confirming ? (
                <div className="flex w-full flex-col gap-3 rounded-lg bg-surface-sunken p-3 text-left">
                  <p className="text-ui-12-strong text-text-primary">
                    Eliminar «{selected.name}»
                  </p>
                  {inUse ? (
                    <>
                      <p className="text-ui-10 text-text-secondary">
                        Elige a qué categoría mover sus movimientos y límites.
                      </p>
                      <SelectField
                        label="Mover a"
                        value={reassignTo}
                        onValueChange={setReassignTo}
                        options={targetOptions}
                      />
                    </>
                  ) : (
                    <p className="text-ui-10 text-text-secondary">
                      No tiene movimientos ni límites.
                    </p>
                  )}
                  <div className="flex flex-wrap justify-end gap-2">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => {
                        setConfirming(false);
                        setReassignTo('');
                      }}
                      disabled={busy}
                    >
                      Cancelar
                    </Button>
                    <Button
                      size="sm"
                      onClick={() => void remove(selected)}
                      loading={busy}
                      disabled={busy || (inUse && !reassignTo)}
                      className="bg-status-danger text-text-inverse"
                    >
                      {inUse ? 'Mover y eliminar' : 'Eliminar'}
                    </Button>
                  </div>
                </div>
              ) : null}
            </div>
          ) : (
            <p className="text-ui-12 text-text-secondary">Elige una categoría de la lista.</p>
          )}
        </div>
      </div>
    </Modal>
  );
}
