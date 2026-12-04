import { describe, expect, it } from 'vitest';
import type { Account, Group, GroupExpense } from '@akari/domain';
import {
  formatAmountInput,
  groupExpenseCurrencyChoices,
  groupExpenseDestinationName,
  groupExpensePayload,
  groupExpensePayerName,
  initialGroupExpenseFormValues,
  previewGroupExpense,
  resetGroupExpenseAfterSave,
  selectedGroupMemberIds,
  validateGroupExpenseForm,
  type GroupExpenseFormValues,
} from '@web/lib/group-expense-form';

const TODAY = '2026-11-29';

const group: Group = {
  id: 'grp-1',
  name: 'Piso',
  currency: 'EUR',
  members: [
    { id: 'm1', name: 'Ana', role: 'admin' },
    { id: 'm2', name: 'Luis', role: 'editor' },
    { id: 'm3', name: 'Marta', role: 'viewer' },
  ],
  createdAt: '2026-01-01',
  updatedAt: '2026-01-01',
};

const account: Account = {
  id: 'acc-1',
  name: 'Cuenta',
  type: 'personal',
  currency: 'EUR',
  initialBalanceMinor: 0,
  includeInTotal: true,
  createdAt: '2026-01-01',
  updatedAt: '2026-01-01',
};

const expense: GroupExpense = {
  id: 'exp-1',
  groupId: 'grp-1',
  payerMemberId: 'm1',
  amountMinor: 9000,
  currency: 'EUR',
  accountId: 'acc-1',
  splitMode: 'equal',
  shares: [
    { memberId: 'm1', amountMinor: 3000 },
    { memberId: 'm2', amountMinor: 3000 },
    { memberId: 'm3', amountMinor: 3000 },
  ],
  date: '2026-11-20',
  concept: 'Cena',
  createdAt: '2026-11-20T00:00:00.000Z',
};

function values(overrides: Partial<GroupExpenseFormValues> = {}): GroupExpenseFormValues {
  return {
    ...initialGroupExpenseFormValues({ group, today: TODAY }),
    concept: 'Cena',
    amount: '120,00',
    ...overrides,
  };
}

describe('valores iniciales', () => {
  it('crea un gasto vacío con todos los miembros seleccionados', () => {
    const initial = initialGroupExpenseFormValues({ group, today: TODAY });

    expect(initial).toMatchObject({
      concept: '',
      amount: '',
      currency: 'EUR',
      rate: '',
      payerMemberId: 'm1',
      accountId: '',
      date: TODAY,
      mode: 'equal',
      percentages: {},
      fixed: {},
    });
    expect(initial.selected).toEqual({ m1: true, m2: true, m3: true });
  });

  it('carga un gasto existente y calcula porcentajes y partes fijas', () => {
    const initial = initialGroupExpenseFormValues({ group, expense, today: TODAY });

    expect(initial).toMatchObject({
      concept: 'Cena',
      amount: '90,00',
      currency: 'EUR',
      rate: '',
      payerMemberId: 'm1',
      accountId: 'acc-1',
      date: '2026-11-20',
      mode: 'equal',
    });
    expect(initial.selected).toEqual({ m1: true, m2: true, m3: true });
    expect(initial.percentages).toEqual({ m1: '33.33', m2: '33.33', m3: '33.33' });
    expect(initial.fixed).toEqual({ m1: '30,00', m2: '30,00', m3: '30,00' });
  });

  it('carga un gasto en otra divisa desde el importe original', () => {
    const initial = initialGroupExpenseFormValues({
      group,
      expense: {
        ...expense,
        originalAmountMinor: 10000,
        originalCurrency: 'USD',
        exchangeRate: 0.9,
      },
      today: TODAY,
    });

    expect(initial).toMatchObject({
      amount: '100,00',
      currency: 'USD',
      rate: '0.9',
    });
  });
});

describe('selección y formato', () => {
  it('devuelve los miembros seleccionados en el orden del grupo', () => {
    expect(
      selectedGroupMemberIds(values({ selected: { m1: true, m2: false, m3: true } }), group),
    ).toEqual(['m1', 'm3']);
  });

  it('formatea importes con dos decimales y separador español', () => {
    expect(formatAmountInput(120000)).toBe('1.200,00');
  });
});

describe('preview del reparto', () => {
  it('reparte por igual', () => {
    const preview = previewGroupExpense({ group, values: values(), memberIncomes: {} });

    expect(preview.groupTotal).toBe(12000);
    expect(preview.shares.map((share) => share.amountMinor)).toEqual([4000, 4000, 4000]);
    expect(preview.perShare).toBe(4000);
    expect(preview.equalShare).toBe(true);
    expect(preview.error).toBeNull();
  });

  it('reparte por porcentajes, con 100/n por defecto', () => {
    const custom = previewGroupExpense({
      group,
      values: values({
        mode: 'percentage',
        percentages: { m1: '50', m2: '30', m3: '20' },
      }),
      memberIncomes: {},
    });
    expect(custom.shares.map((share) => share.amountMinor)).toEqual([6000, 3600, 2400]);

    const defaults = previewGroupExpense({
      group,
      values: values({ mode: 'percentage', percentages: {} }),
      memberIncomes: {},
    });
    expect(defaults.shares.map((share) => share.amountMinor)).toEqual([4000, 4000, 4000]);
  });

  it('avisa si los porcentajes no suman 100', () => {
    const preview = previewGroupExpense({
      group,
      values: values({
        mode: 'percentage',
        percentages: { m1: '50', m2: '20', m3: '20' },
      }),
      memberIncomes: {},
    });

    expect(preview.error).toBe('Los porcentajes deben sumar 100 %');
    expect(preview.shares).toEqual([]);
  });

  it('reparte según ingresos y avisa si nadie declara ingresos', () => {
    const preview = previewGroupExpense({
      group,
      values: values({ mode: 'income' }),
      memberIncomes: { m1: 3000, m2: 1000, m3: 0 },
    });
    expect(preview.shares.map((share) => share.amountMinor)).toEqual([9000, 3000, 0]);

    const empty = previewGroupExpense({
      group,
      values: values({ mode: 'income' }),
      memberIncomes: {},
    });
    expect(empty.error).toBeTruthy();
  });

  it('reparte cantidades fijas y avisa si no suman el total', () => {
    const valid = previewGroupExpense({
      group,
      values: values({
        mode: 'fixed',
        fixed: { m1: '40,00', m2: '40,00', m3: '40,00' },
      }),
      memberIncomes: {},
    });
    expect(valid.shares.map((share) => share.amountMinor)).toEqual([4000, 4000, 4000]);

    const invalid = previewGroupExpense({
      group,
      values: values({
        mode: 'fixed',
        fixed: { m1: '40,00', m2: '40,00', m3: '30,00' },
      }),
      memberIncomes: {},
    });
    expect(invalid.error).toBeTruthy();
  });

  it('convierte el importe con el tipo de cambio', () => {
    const preview = previewGroupExpense({
      group,
      values: values({ amount: '100,00', currency: 'USD', rate: '0,9' }),
      memberIncomes: {},
    });

    expect(preview.amountMinor).toBe(10000);
    expect(preview.groupTotal).toBe(9000);
    expect(preview.shares.map((share) => share.amountMinor)).toEqual([3000, 3000, 3000]);
  });

  it('no calcula nada sin importe o sin participantes', () => {
    expect(
      previewGroupExpense({ group, values: values({ amount: '' }), memberIncomes: {} }),
    ).toMatchObject({ shares: [], error: null, groupTotal: 0 });

    expect(
      previewGroupExpense({
        group,
        values: values({ selected: { m1: false, m2: false, m3: false } }),
        memberIncomes: {},
      }),
    ).toMatchObject({ shares: [], error: null, memberIds: [] });
  });
});

describe('validación', () => {
  it('acepta un gasto válido', () => {
    const formValues = values();
    const preview = previewGroupExpense({ group, values: formValues, memberIncomes: {} });
    const result = validateGroupExpenseForm({ group, values: formValues, preview });

    expect(result).toEqual({ error: null, canSubmit: true });
  });

  it('valida concepto, importe, tipo de cambio y participantes', () => {
    const check = (overrides: Partial<GroupExpenseFormValues>) => {
      const formValues = values(overrides);
      const preview = previewGroupExpense({ group, values: formValues, memberIncomes: {} });
      return validateGroupExpenseForm({ group, values: formValues, preview });
    };

    expect(check({ concept: ' ' }).error).toBe('El concepto es obligatorio');
    expect(check({ amount: '' }).error).toBe('Introduce un importe válido');
    expect(check({ currency: 'USD', rate: '' }).error).toBe('Indica el tipo de cambio aplicado');
    expect(
      check({ selected: { m1: false, m2: false, m3: false } }).error,
    ).toBe('Selecciona al menos un participante');
  });

  it('bloquea el envío cuando el preview tiene error, sin duplicarlo', () => {
    const formValues = values({
      mode: 'percentage',
      percentages: { m1: '50', m2: '20', m3: '20' },
    });
    const preview = previewGroupExpense({ group, values: formValues, memberIncomes: {} });
    const result = validateGroupExpenseForm({ group, values: formValues, preview });

    expect(result).toEqual({ error: null, canSubmit: false });
  });
});

describe('payload', () => {
  it('guarda en la divisa del grupo sin datos de conversión', () => {
    const formValues = values({ accountId: 'acc-1' });
    const preview = previewGroupExpense({ group, values: formValues, memberIncomes: {} });
    const payload = groupExpensePayload({ group, values: formValues, preview });

    expect(payload).toMatchObject({
      groupId: 'grp-1',
      payerMemberId: 'm1',
      amountMinor: 12000,
      originalAmountMinor: undefined,
      originalCurrency: undefined,
      exchangeRate: null,
      accountId: 'acc-1',
      splitMode: 'equal',
      concept: 'Cena',
    });
    expect(payload.shares).toHaveLength(3);
  });

  it('conserva el importe original y el tipo de cambio', () => {
    const formValues = values({ amount: '100,00', currency: 'USD', rate: '0,9' });
    const preview = previewGroupExpense({ group, values: formValues, memberIncomes: {} });
    const payload = groupExpensePayload({ group, values: formValues, preview });

    expect(payload).toMatchObject({
      amountMinor: 9000,
      originalAmountMinor: 10000,
      originalCurrency: 'USD',
      exchangeRate: 0.9,
    });
  });
});

describe('opciones y nombres', () => {
  it('incluye la divisa del grupo y las habituales sin duplicados', () => {
    expect(groupExpenseCurrencyChoices(group).map((option) => option.value)).toEqual([
      'EUR',
      'USD',
      'GBP',
    ]);
  });

  it('resuelve pagador y destino', () => {
    expect(groupExpensePayerName(group, 'm2')).toBe('Luis');
    expect(groupExpensePayerName(group, 'missing')).toBeUndefined();
    expect(groupExpenseDestinationName([account], 'acc-1', 'Piso')).toBe('Cuenta');
    expect(groupExpenseDestinationName([], 'acc-1', 'Piso')).toBe('Piso');
  });

  it('devuelve el parche de limpieza tras guardar', () => {
    expect(resetGroupExpenseAfterSave()).toEqual({
      concept: '',
      amount: '',
      rate: '',
      fixed: {},
      percentages: {},
    });
  });
});
