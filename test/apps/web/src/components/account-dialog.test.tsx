import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Account } from '@akari/domain';

const push = vi.hoisted(() => vi.fn());

vi.mock('next/navigation', () => ({ useRouter: () => ({ push }) }));

vi.mock('@web/components/forms/account-form', () => ({
  AccountForm: ({
    account,
    currentBalanceMinor,
    onSaved,
  }: {
    account?: { id: string; name: string };
    currentBalanceMinor?: number;
    onSaved?: (account: { id: string; name: string }) => void;
  }) => (
    <div data-testid="account-form" data-balance={currentBalanceMinor}>
      <span>{account?.name ?? 'nueva'}</span>
      <button type="button" onClick={() => onSaved?.(account ?? { id: 'acc-new', name: 'Nueva' })}>
        guardar-mock
      </button>
    </div>
  ),
}));

import { AccountDialog } from '@web/components/account-dialog';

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

beforeEach(() => {
  push.mockReset();
});

describe('AccountDialog', () => {
  it('crea una cuenta nueva y navega a su detalle', async () => {
    const onClose = vi.fn();
    render(<AccountDialog open onClose={onClose} />);

    expect(screen.getByRole('dialog', { name: 'Nueva cuenta' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Guardar cuenta' })).toHaveAttribute(
      'form',
      'account-dialog-form',
    );
    expect(screen.queryByRole('button', { name: /Eliminar cuenta/ })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'guardar-mock' }));
    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(push).toHaveBeenCalledWith('/cuentas/acc-new');
  });

  it('edita una cuenta existente y expone la acción de eliminar', async () => {
    const onClose = vi.fn();
    const onDelete = vi.fn();
    render(
      <AccountDialog
        open
        onClose={onClose}
        account={account}
        currentBalanceMinor={-5000}
        onDelete={onDelete}
      />,
    );

    expect(screen.getByRole('dialog', { name: 'Editar cuenta' })).toBeInTheDocument();
    expect(screen.getByTestId('account-form')).toHaveAttribute('data-balance', '-5000');
    expect(screen.getByRole('button', { name: 'Guardar cambios' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Eliminar cuenta/ }));
    expect(onDelete).toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'guardar-mock' }));
    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(push).not.toHaveBeenCalled();
  });
});
