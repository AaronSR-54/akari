import { describe, expect, it } from 'vitest';
import type { Account } from '@akari/domain';
import {
  accountPayload,
  initialAccountFormValues,
  parseTaeBps,
  validateAccountForm,
  type AccountFormValues,
} from '@web/lib/account-form';

const account: Account = {
  id: 'acc-1',
  name: 'Cuenta',
  type: 'deposit',
  bankId: 'bbva',
  currency: 'USD',
  initialBalanceMinor: 123456,
  taeBps: 250,
  includeInTotal: false,
  createdAt: '2026-01-01',
  updatedAt: '2026-01-01',
};

function values(overrides: Partial<AccountFormValues> = {}): AccountFormValues {
  return {
    ...initialAccountFormValues({ primaryCurrency: 'EUR' }),
    name: 'Cuenta',
    balance: '100,00',
    ...overrides,
  };
}

describe('valores iniciales', () => {
  it('crea una cuenta personal con la divisa principal', () => {
    expect(initialAccountFormValues({ primaryCurrency: 'EUR' })).toEqual({
      name: '',
      type: 'personal',
      bankId: 'other',
      currency: 'EUR',
      balance: '',
      tae: '',
      includeInTotal: true,
    });
  });

  it('prioriza la divisa por defecto sobre la principal', () => {
    expect(
      initialAccountFormValues({ defaultCurrency: 'USD', primaryCurrency: 'EUR' }).currency,
    ).toBe('USD');
  });

  it('carga una cuenta existente', () => {
    expect(initialAccountFormValues({ account })).toEqual({
      name: 'Cuenta',
      type: 'deposit',
      bankId: 'bbva',
      currency: 'USD',
      balance: '1234,56',
      tae: '2.5',
      includeInTotal: false,
    });
  });

  it('precarga el saldo actual en edición aunque sea negativo', () => {
    expect(initialAccountFormValues({ account, currentBalanceMinor: -5000 }).balance).toBe(
      '-50,00',
    );
  });
});

describe('validación', () => {
  it('acepta datos válidos', () => {
    expect(validateAccountForm(values())).toEqual({});
  });

  it('valida nombre, saldo y TAE', () => {
    expect(validateAccountForm(values({ name: ' ' })).name).toBe('El nombre es obligatorio');
    expect(validateAccountForm(values({ balance: '' })).balance).toBe(
      'El saldo inicial es obligatorio',
    );
    expect(validateAccountForm(values({ balance: '0' })).balance).toBe(
      'El saldo inicial debe ser mayor que cero',
    );
    expect(validateAccountForm(values({ tae: '150' })).tae).toBe(
      'La TAE debe estar entre 0 y 100 %',
    );
  });

  it('en edición acepta saldo cero o negativo y solo exige que exista', () => {
    expect(validateAccountForm(values({ balance: '0' }), 'edit')).toEqual({});
    expect(validateAccountForm(values({ balance: '-50,00' }), 'edit')).toEqual({});
    expect(validateAccountForm(values({ balance: '' }), 'edit').balance).toBe(
      'El saldo actual es obligatorio',
    );
  });
});

describe('payload', () => {
  it('convierte saldo y TAE', () => {
    expect(accountPayload(values({ tae: '2,5' }))).toEqual({
      name: 'Cuenta',
      type: 'personal',
      bankId: 'other',
      currency: 'EUR',
      initialBalanceMinor: 10000,
      taeBps: 250,
      includeInTotal: true,
    });
  });

  it('deja la TAE vacía como nula', () => {
    expect(parseTaeBps('')).toBeNull();
    expect(accountPayload(values()).taeBps).toBeNull();
  });
});
