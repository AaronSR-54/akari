import { describe, expect, it } from 'vitest';
import type { Account, Recurrence } from '@akari/domain';
import {
  initialRecurrenceFormValues,
  recurrenceFixedAccount,
  recurrencePayload,
  selectRecurrenceAccount,
  validateRecurrenceForm,
  type RecurrenceFormValues,
} from '@web/lib/recurrence-form';

const TODAY = '2026-11-29';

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

const other: Account = { ...account, id: 'acc-2', name: 'Otra' };

const recurrence: Recurrence = {
  id: 'rec-1',
  accountId: 'acc-1',
  type: 'expense',
  amountMinor: 1299,
  currency: 'EUR',
  concept: 'Vídeo',
  category: 'Suscripciones',
  frequency: 'monthly',
  nextDate: '2026-12-01',
  endDate: '2027-12-01',
  createdAt: '2026-01-01',
};

function values(overrides: Partial<RecurrenceFormValues> = {}): RecurrenceFormValues {
  return {
    ...initialRecurrenceFormValues({ accounts: [account], today: TODAY }),
    concept: 'Vídeo',
    amount: '12,99',
    ...overrides,
  };
}

describe('valores iniciales', () => {
  it('crea una recurrencia vacía con la primera cuenta y hoy', () => {
    expect(initialRecurrenceFormValues({ accounts: [account], today: TODAY })).toEqual({
      accountId: 'acc-1',
      type: 'expense',
      amount: '',
      concept: '',
      category: 'Suscripciones',
      frequency: 'monthly',
      nextDate: TODAY,
      endDate: '',
    });
  });

  it('respeta la cuenta fija', () => {
    expect(
      initialRecurrenceFormValues({ accounts: [account, other], account: other, today: TODAY })
        .accountId,
    ).toBe('acc-2');
  });

  it('carga una recurrencia existente', () => {
    const initial = initialRecurrenceFormValues({
      accounts: [account],
      recurrence,
      today: TODAY,
    });

    expect(initial).toEqual({
      accountId: 'acc-1',
      type: 'expense',
      amount: '12,99',
      concept: 'Vídeo',
      category: 'Suscripciones',
      frequency: 'monthly',
      nextDate: '2026-12-01',
      endDate: '2027-12-01',
    });
  });
});

describe('cuenta', () => {
  it('fija la cuenta de la recurrencia al editar', () => {
    expect(recurrenceFixedAccount({ accounts: [account], recurrence })).toBe(account);
    expect(recurrenceFixedAccount({ accounts: [account], account: other })).toBe(other);
  });

  it('resuelve la cuenta fija o la del selector', () => {
    expect(
      selectRecurrenceAccount({ accounts: [account, other], recurrence, accountId: 'acc-2' }),
    ).toBe(account);
    expect(selectRecurrenceAccount({ accounts: [account, other], accountId: 'acc-2' })).toBe(other);
    expect(selectRecurrenceAccount({ accounts: [account], accountId: 'missing' })).toBeUndefined();
  });
});

describe('validación', () => {
  it('acepta datos válidos', () => {
    expect(validateRecurrenceForm({ values: values(), account })).toEqual({});
  });

  it('valida cuenta, importe, concepto y fechas', () => {
    expect(validateRecurrenceForm({ values: values(), account: undefined }).accountId).toBeTruthy();
    expect(
      validateRecurrenceForm({ values: values({ amount: '0' }), account }).amount,
    ).toBe('El importe debe ser mayor que cero');
    expect(
      validateRecurrenceForm({ values: values({ concept: ' ' }), account }).concept,
    ).toBe('El concepto es obligatorio');
    expect(
      validateRecurrenceForm({ values: values({ nextDate: '' }), account }).nextDate,
    ).toBe('La próxima fecha es obligatoria');
    expect(
      validateRecurrenceForm({ values: values({ endDate: '2026-01-01' }), account }).endDate,
    ).toBe('La fecha de fin no puede ser anterior a la próxima fecha');
  });
});

describe('payload', () => {
  it('convierte el importe y conserva los campos', () => {
    expect(recurrencePayload({ values: values(), account })).toEqual({
      accountId: 'acc-1',
      type: 'expense',
      amountMinor: 1299,
      concept: 'Vídeo',
      category: 'Suscripciones',
      frequency: 'monthly',
      nextDate: TODAY,
      endDate: null,
    });
  });
});
