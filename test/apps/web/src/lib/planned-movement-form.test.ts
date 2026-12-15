import { describe, expect, it } from 'vitest';
import type { Account, PlannedMovement } from '@akari/domain';
import {
  initialPlannedMovementFormValues,
  plannedMovementPayload,
  selectPlannedMovementAccount,
  validatePlannedMovementForm,
} from '@web/lib/planned-movement-form';

const account: Account = {
  id: 'acc-1',
  name: 'Cuenta diaria',
  type: 'personal',
  currency: 'EUR',
  initialBalanceMinor: 100000,
  includeInTotal: true,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

const planned: PlannedMovement = {
  id: 'pln-1',
  accountId: 'acc-1',
  type: 'expense',
  amountMinor: 4500,
  currency: 'EUR',
  date: '2026-11-27',
  concept: 'Cena',
  category: 'Ocio',
  note: 'Con Ana',
  createdAt: '2026-11-20T10:00:00.000Z',
};

describe('planned movement form helpers', () => {
  it('inicializa los valores desde la partida o desde la cuenta', () => {
    expect(
      initialPlannedMovementFormValues({
        accounts: [account],
        planned,
        today: '2026-11-30',
      }),
    ).toEqual({
      accountId: 'acc-1',
      type: 'expense',
      amount: '45,00',
      concept: 'Cena',
      category: 'Ocio',
      date: '2026-11-27',
      note: 'Con Ana',
    });

    expect(
      initialPlannedMovementFormValues({
        accounts: [account],
        defaultDate: '2026-12-01',
        today: '2026-11-30',
      }),
    ).toMatchObject({ accountId: 'acc-1', amount: '', date: '2026-12-01', note: '' });
  });

  it('valida cuenta, importe, concepto y fecha', () => {
    const errors = validatePlannedMovementForm({
      account: undefined,
      values: {
        accountId: '',
        type: 'expense',
        amount: '0',
        concept: '  ',
        category: 'Ocio',
        date: '',
        note: '',
      },
    });

    expect(errors).toEqual({
      accountId: 'Selecciona una cuenta',
      amount: 'El importe debe ser mayor que cero',
      concept: 'El concepto es obligatorio',
      date: 'La fecha es obligatoria',
    });
  });

  it('construye el input con la nota recortada y la cuenta seleccionada', () => {
    const values = {
      accountId: 'acc-1',
      type: 'expense' as const,
      amount: '12,50',
      concept: 'Cine',
      category: 'Ocio',
      date: '2026-12-02',
      note: '  entrada  ',
    };

    expect(selectPlannedMovementAccount([account], 'acc-1')?.name).toBe('Cuenta diaria');
    expect(plannedMovementPayload({ values, account })).toEqual({
      accountId: 'acc-1',
      type: 'expense',
      amountMinor: 1250,
      date: '2026-12-02',
      concept: 'Cine',
      category: 'Ocio',
      note: 'entrada',
    });
  });
});
