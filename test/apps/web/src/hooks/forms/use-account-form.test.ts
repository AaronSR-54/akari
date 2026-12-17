import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { FormEvent } from 'react';
import type { Account } from '@akari/domain';

const createAccount = vi.hoisted(() => vi.fn());
const updateAccount = vi.hoisted(() => vi.fn());
const toast = vi.hoisted(() => vi.fn());
const settings = vi.hoisted(() => ({ value: { primaryCurrency: 'EUR' } as { primaryCurrency: string } | undefined }));

vi.mock('@web/components/providers', () => ({
  useData: () => ({ repositories: { name: 'repositories' } }),
}));

vi.mock('@web/hooks/data/settings', () => ({
  useSettings: () => settings.value,
}));

vi.mock('@akari/domain', async () => {
  const actual = await vi.importActual<typeof import('@akari/domain')>('@akari/domain');
  return { ...actual, createAccount, updateAccount };
});

vi.mock('@akari/ui', async () => {
  const actual = await vi.importActual<typeof import('@akari/ui')>('@akari/ui');
  return { ...actual, useToast: () => ({ toast }) };
});

import { useAccountForm } from '@web/hooks/forms/use-account-form';

const repositories = { name: 'repositories' };

const account: Account = {
  id: 'acc-1',
  name: 'Cuenta diaria',
  type: 'personal',
  currency: 'USD',
  initialBalanceMinor: 12345,
  taeBps: 150,
  bankId: 'other',
  includeInTotal: true,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

const saved: Account = { ...account, id: 'acc-new', name: 'Nueva' };
const event = { preventDefault: vi.fn() } as unknown as FormEvent<HTMLFormElement>;

beforeEach(() => {
  for (const fn of [createAccount, updateAccount, toast]) fn.mockReset();
  settings.value = { primaryCurrency: 'EUR' };
  createAccount.mockResolvedValue(saved);
  updateAccount.mockResolvedValue(saved);
});

describe('useAccountForm', () => {
  it('parte de la cuenta existente con importes y TAE formateados', () => {
    const { result } = renderHook(() => useAccountForm({ account, onSaved: vi.fn() }));

    expect(result.current.name).toBe('Cuenta diaria');
    expect(result.current.currency).toBe('USD');
    expect(result.current.balance).toBe('123,45');
    expect(result.current.tae).toBe('1.5');
    expect(result.current.includeInTotal).toBe(true);
  });

  it('usa la divisa principal como valor inicial al crear', async () => {
    settings.value = { primaryCurrency: 'GBP' };
    const { result } = renderHook(() => useAccountForm({ onSaved: vi.fn() }));

    await waitFor(() => expect(result.current.currency).toBe('GBP'));
  });

  it('valida nombre, saldo y TAE antes de guardar', async () => {
    const { result } = renderHook(() => useAccountForm({ onSaved: vi.fn() }));

    act(() => {
      result.current.setBalance('0');
      result.current.setTae('150');
    });
    await act(() => result.current.submit(event));

    expect(result.current.errors).toEqual({
      name: 'El nombre es obligatorio',
      balance: 'El saldo inicial debe ser mayor que cero',
      tae: 'La TAE debe estar entre 0 y 100 %',
    });
    expect(createAccount).not.toHaveBeenCalled();
  });

  it('crea la cuenta y avisa al terminar', async () => {
    const onSaved = vi.fn();
    const { result } = renderHook(() => useAccountForm({ onSaved }));

    act(() => {
      result.current.setName('Nueva');
      result.current.setBalance('500');
    });
    await act(() => result.current.submit(event));

    expect(createAccount).toHaveBeenCalledWith(repositories, {
      name: 'Nueva',
      type: 'personal',
      bankId: 'other',
      currency: 'EUR',
      initialBalanceMinor: 50000,
      taeBps: null,
      includeInTotal: true,
    });
    expect(toast).toHaveBeenCalledWith({ title: 'Cuenta creada', tone: 'success' });
    expect(onSaved).toHaveBeenCalledWith(saved);
  });

  it('actualiza una cuenta existente', async () => {
    const onSaved = vi.fn();
    const { result } = renderHook(() => useAccountForm({ account, onSaved }));

    await act(() => result.current.submit(event));

    expect(updateAccount).toHaveBeenCalledWith(
      repositories,
      'acc-1',
      expect.objectContaining({
        name: 'Cuenta diaria',
        initialBalanceMinor: 12345,
        taeBps: 150,
      }),
      { today: expect.any(Date) },
    );
    expect(toast).toHaveBeenCalledWith({ title: 'Cuenta actualizada', tone: 'success' });
    expect(onSaved).toHaveBeenCalledWith(saved);
  });

  it('precarga el saldo actual y acepta un saldo negativo en edición', async () => {
    const { result } = renderHook(() =>
      useAccountForm({ account, currentBalanceMinor: -5000, onSaved: vi.fn() }),
    );

    expect(result.current.balance).toBe('-50,00');
    await act(() => result.current.submit(event));

    expect(updateAccount).toHaveBeenCalledWith(
      repositories,
      'acc-1',
      expect.objectContaining({ initialBalanceMinor: -5000 }),
      { today: expect.any(Date) },
    );
  });

  it('muestra el error de guardado y deja de estar ocupado', async () => {
    createAccount.mockRejectedValue(new Error('Sin espacio'));
    const { result } = renderHook(() => useAccountForm({ onSaved: vi.fn() }));

    act(() => {
      result.current.setName('Nueva');
      result.current.setBalance('500');
    });
    await act(() => result.current.submit(event));

    expect(toast).toHaveBeenCalledWith({
      title: 'Revisa los datos',
      description: 'Sin espacio',
      tone: 'error',
    });
    expect(result.current.saving).toBe(false);
  });
});
