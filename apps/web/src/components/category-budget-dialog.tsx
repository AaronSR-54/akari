'use client';

import { useState } from 'react';
import {
  createCategoryBudget,
  decimalString,
  deleteCategoryBudget,
  money,
  parseAmountToMinor,
  updateCategoryBudget,
  type BudgetPeriod,
  type CategoryBudget,
} from '@akari/domain';
import {
  AmountField,
  CategoryDot,
  Button,
  Modal,
  SegmentedControl,
  SelectField,
  useToast,
} from '@akari/ui';
import { useData } from './providers';
import { movementCategories } from '../lib/options';
import { useCategories } from './hooks';
import { errorMessage } from '../lib/format';

const periodOptions: Array<{ value: BudgetPeriod; label: string }> = [
  { value: 'monthly', label: 'Mensual' },
  { value: 'weekly', label: 'Semanal' },
  { value: 'yearly', label: 'Anual' },
];

const currencyOptionsFor = (currencies: string[]) =>
  currencies.map((currency) => ({ value: currency, label: currency }));

export function CategoryBudgetDialog({
  open,
  onClose,
  budget = null,
  defaultCurrency,
  defaultPeriod = 'monthly',
  currencies,
}: {
  open: boolean;
  onClose: () => void;
  budget?: CategoryBudget | null;
  defaultCurrency: string;
  defaultPeriod?: BudgetPeriod;
  currencies: string[];
}) {
  const { repositories } = useData();
  const { toast } = useToast();
  const catalog = useCategories();
  const catalogNames = (catalog ?? []).map((item) => item.name);
  const catalogColors = Object.fromEntries(
    (catalog ?? []).map((item) => [item.name, item.color]),
  );
  const baseCategories = (catalogNames.length > 0 ? catalogNames : movementCategories).filter(
    (name) => name !== 'Ingresos',
  );
  const categoryOptions = baseCategories.includes(budget?.category ?? '')
    ? baseCategories
    : [...baseCategories, ...(budget ? [budget.category] : [])];
  const [category, setCategory] = useState(
    budget?.category ?? baseCategories[0] ?? movementCategories[0]!,
  );
  const [amount, setAmount] = useState(
    budget ? decimalString(money(budget.amountMinor, budget.currency)).replace('.', ',') : '',
  );
  const [period, setPeriod] = useState<BudgetPeriod>(budget?.period ?? defaultPeriod);
  const [currency, setCurrency] = useState(budget?.currency ?? defaultCurrency);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const close = () => {
    setSaving(false);
    setDeleting(false);
    setConfirming(false);
    onClose();
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const minor = parseAmountToMinor(amount, currency);
    if (minor === null || minor <= 0) {
      setErrors({ amount: 'Introduce un importe mayor que cero' });
      return;
    }
    setErrors({});
    setSaving(true);
    try {
      const input = { category, amountMinor: minor, currency, period };
      if (budget) await updateCategoryBudget(repositories, budget.id, input);
      else await createCategoryBudget(repositories, input);
      toast({
        title: budget ? 'Límite actualizado' : 'Límite creado',
        description: `${category} · ${periodOptions.find((option) => option.value === period)?.label.toLocaleLowerCase('es')}`,
        tone: 'success',
      });
      close();
    } catch (error) {
      const message = errorMessage(error, 'No se ha podido guardar el límite');
      if (/ya existe/i.test(message)) setErrors({ category: message });
      else toast({ title: 'Revisa los datos', description: message, tone: 'error' });
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!budget) return;
    setDeleting(true);
    try {
      await deleteCategoryBudget(repositories, budget.id);
      toast({ title: 'Límite eliminado', tone: 'success' });
      close();
    } catch {
      toast({ title: 'No se ha podido eliminar el límite', tone: 'error' });
      setDeleting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={close}
      title={budget ? 'Editar límite' : 'Nuevo límite'}
      footer={
        confirming ? (
          <>
            <Button variant="secondary" onClick={() => setConfirming(false)} disabled={deleting}>
              Cancelar
            </Button>
            <Button
              onClick={remove}
              loading={deleting}
              className="bg-status-danger text-text-inverse"
            >
              Eliminar límite
            </Button>
          </>
        ) : (
          <>
            {budget ? (
              <Button
                variant="tertiary"
                onClick={() => setConfirming(true)}
                disabled={saving || deleting}
              >
                Eliminar
              </Button>
            ) : null}
            <Button variant="secondary" onClick={close} disabled={saving || deleting}>
              Cancelar
            </Button>
            <Button type="submit" form="category-budget-form" loading={saving} disabled={deleting}>
              {budget ? 'Guardar' : 'Crear límite'}
            </Button>
          </>
        )
      }
    >
      <form id="category-budget-form" onSubmit={submit} noValidate className="flex flex-col gap-4">
        <SelectField
          label="Categoría"
          value={category}
          onValueChange={setCategory}
          options={categoryOptions.map((option) => ({
            value: option,
            label: option,
            icon: <CategoryDot color={catalogColors[option]} />,
          }))}
          error={errors.category}
          help="Un límite por categoría y divisa."
        />
        <AmountField
          label="Importe del límite"
          value={amount}
          currency={currency}
          onChange={(event) => setAmount(event.target.value)}
          error={errors.amount}
          required
          autoFocus
          placeholder="0,00"
        />
        {currencies.length > 1 ? (
          <SelectField
            label="Divisa"
            value={currency}
            onValueChange={setCurrency}
            options={currencyOptionsFor(currencies)}
          />
        ) : null}
        <div className="flex flex-col gap-2">
          <p className="text-ui-11-strong text-text-primary">Periodo</p>
          <SegmentedControl
            ariaLabel="Periodo del límite"
            options={periodOptions}
            value={period}
            onChange={setPeriod}
          />
          <p className="text-ui-10 text-text-secondary">
            El límite se reinicia al empezar cada periodo natural.
          </p>
        </div>
        {confirming ? (
          <div
            role="alert"
            className="flex flex-col gap-2 rounded-lg border border-status-danger/30 bg-status-danger-soft px-4 py-3 text-status-danger-text"
          >
            <p className="text-ui-12-strong">¿Eliminar el límite de {budget?.category}?</p>
            <p className="text-ui-11">
              Se dejará de hacer seguimiento de esa categoría. Los movimientos no se borran.
            </p>
          </div>
        ) : null}
      </form>
    </Modal>
  );
}
