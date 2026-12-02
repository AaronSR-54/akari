import { describe, expect, it } from 'vitest';
import type { Account, Category, Movement } from '@akari/domain';
import {
  defaultMovementMember,
  initialMovementFormValues,
  movementCategoryChoices,
  movementMemberForAccount,
  movementPayload,
  selectMovementAccount,
  validateMovementForm,
  type MovementFormValues,
} from '@web/lib/movement-form';

const TODAY = '2026-11-29';

const personal: Account = {
  id: 'acc-1',
  name: 'Cuenta',
  type: 'personal',
  currency: 'EUR',
  initialBalanceMinor: 0,
  includeInTotal: true,
  members: [
    { id: 'm1', name: 'Ana', role: 'admin' },
    { id: 'm2', name: 'Luis', role: 'editor' },
  ],
  createdAt: '2026-01-01',
  updatedAt: '2026-01-01',
};

const other: Account = {
  ...personal,
  id: 'acc-2',
  name: 'Otra',
  members: [{ id: 'm3', name: 'Marta', role: 'admin' }],
};

const movement: Movement = {
  id: 'mov-1',
  accountId: 'acc-1',
  type: 'expense',
  amountMinor: 1234,
  currency: 'EUR',
  date: '2026-11-20',
  concept: 'Cena',
  category: 'Ocio',
  note: 'Con amigos',
  memberId: 'm2',
  createdAt: '2026-11-20T00:00:00.000Z',
};

function values(overrides: Partial<MovementFormValues> = {}): MovementFormValues {
  return {
    ...initialMovementFormValues({
      accounts: [personal],
      today: TODAY,
      currentUserName: 'Ana',
    }),
    concept: 'Cena',
    amount: '12,34',
    ...overrides,
  };
}

describe('valores iniciales', () => {
  it('crea un movimiento vacío con la primera cuenta y el miembro de la persona', () => {
    const initial = initialMovementFormValues({
      accounts: [personal],
      today: TODAY,
      currentUserName: 'Ana',
    });

    expect(initial).toMatchObject({
      type: 'expense',
      accountId: 'acc-1',
      memberId: 'm1',
      amount: '',
      date: TODAY,
      concept: '',
      category: 'Alimentación',
      note: '',
      repeat: false,
      frequency: 'monthly',
    });
  });

  it('respeta la cuenta por defecto y el tipo', () => {
    const initial = initialMovementFormValues({
      accounts: [personal, other],
      defaultAccountId: 'acc-2',
      defaultType: 'income',
      today: TODAY,
      currentUserName: 'Ana',
    });

    expect(initial.accountId).toBe('acc-2');
    expect(initial.type).toBe('income');
    expect(initial.memberId).toBe('m3');
  });

  it('carga un movimiento existente', () => {
    const initial = initialMovementFormValues({
      accounts: [personal],
      movement,
      today: TODAY,
      currentUserName: 'Ana',
    });

    expect(initial).toMatchObject({
      type: 'expense',
      accountId: 'acc-1',
      memberId: 'm2',
      amount: '12,34',
      date: '2026-11-20',
      concept: 'Cena',
      category: 'Ocio',
      note: 'Con amigos',
    });
  });
});

describe('miembro y cuenta', () => {
  it('elige el miembro por nombre o el primero', () => {
    expect(defaultMovementMember(personal, 'Luis')).toBe('m2');
    expect(defaultMovementMember(personal, 'Nadie')).toBe('m1');
    expect(defaultMovementMember(undefined, 'Ana')).toBeNull();
  });

  it('mantiene el miembro del movimiento al cambiar a su propia cuenta', () => {
    expect(
      movementMemberForAccount({
        accounts: [personal, other],
        movement,
        accountId: 'acc-1',
        currentUserName: 'Ana',
      }),
    ).toBe('m2');
  });

  it('recalcula el miembro al cambiar de cuenta', () => {
    expect(
      movementMemberForAccount({
        accounts: [personal, other],
        movement,
        accountId: 'acc-2',
        currentUserName: 'Ana',
      }),
    ).toBe('m3');
  });

  it('encuentra la cuenta por id', () => {
    expect(selectMovementAccount([personal, other], 'acc-2')).toBe(other);
    expect(selectMovementAccount([personal], 'missing')).toBeUndefined();
  });
});

describe('validación', () => {
  it('acepta un movimiento válido', () => {
    expect(
      validateMovementForm({ values: values(), members: personal.members, currency: 'EUR' }),
    ).toEqual({});
  });

  it('valida cuenta, concepto e importe', () => {
    expect(
      validateMovementForm({
        values: values({ accountId: '', concept: ' ' }),
        members: [],
        currency: 'EUR',
      }),
    ).toMatchObject({
      accountId: 'Selecciona una cuenta',
      concept: 'El concepto es obligatorio',
    });

    expect(
      validateMovementForm({
        values: values({ amount: 'abc' }),
        members: personal.members,
        currency: 'EUR',
      }).amount,
    ).toBe('Introduce un importe válido');

    expect(
      validateMovementForm({
        values: values({ amount: '0' }),
        members: personal.members,
        currency: 'EUR',
      }).amount,
    ).toBe('El importe debe ser mayor que cero');
  });

  it('exige miembro cuando la cuenta tiene miembros', () => {
    expect(
      validateMovementForm({
        values: values({ memberId: null }),
        members: personal.members,
        currency: 'EUR',
      }).memberId,
    ).toBe('Selecciona un miembro');
  });
});

describe('payload', () => {
  it('convierte el importe y conserva los campos', () => {
    const payload = movementPayload({
      values: values(),
      members: personal.members,
      currency: 'EUR',
    });

    expect(payload).toEqual({
      accountId: 'acc-1',
      type: 'expense',
      amountMinor: 1234,
      date: TODAY,
      concept: 'Cena',
      category: 'Alimentación',
      note: '',
      memberId: 'm1',
    });
  });

  it('quita el miembro cuando la cuenta no tiene miembros', () => {
    const payload = movementPayload({
      values: values({ memberId: 'm1' }),
      members: undefined,
      currency: 'EUR',
    });

    expect(payload.memberId).toBeNull();
  });
});

describe('categorías', () => {
  const catalog: Category[] = [
    {
      id: 'cat-ocio',
      name: 'Ocio',
      color: 'plum',
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    },
    {
      id: 'cat-comida',
      name: 'Comida',
      color: 'amber',
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    },
  ];

  it('usa el catálogo con su color', () => {
    expect(movementCategoryChoices({ catalog, currentCategory: 'Ocio' })).toEqual([
      { value: 'Ocio', label: 'Ocio', color: 'plum' },
      { value: 'Comida', label: 'Comida', color: 'amber' },
    ]);
  });

  it('añade la categoría actual si no está en el catálogo', () => {
    expect(
      movementCategoryChoices({ catalog, currentCategory: 'Transporte' }).at(-1),
    ).toEqual({ value: 'Transporte', label: 'Transporte' });
  });

  it('usa las opciones base sin catálogo', () => {
    const choices = movementCategoryChoices({ catalog: undefined, currentCategory: 'Alimentación' });
    expect(choices.some((choice) => choice.value === 'Alimentación')).toBe(true);
  });
});
