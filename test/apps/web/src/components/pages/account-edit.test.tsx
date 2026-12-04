import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Account, Movement } from '@akari/domain';

const mocks = vi.hoisted(() => ({
  account: undefined as Account | null | undefined,
  movements: undefined as Movement[] | undefined,
  deleteAccount: vi.fn(),
  push: vi.fn(),
  toast: vi.fn(),
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: mocks.push }),
}));

vi.mock('next/link', () => ({
  default: ({
    href,
    children,
    ...props
  }: {
    href: string;
    children: React.ReactNode;
  }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

vi.mock('@web/hooks', () => ({
  useAccount: () => mocks.account,
  useMovements: () => mocks.movements,
  useSettings: () => ({ shellMode: 'sidebar' }),
}));

vi.mock('@web/components/providers', () => ({
  useData: () => ({ repositories: { name: 'repositories' } }),
}));

vi.mock('@web/components/forms/account-form', () => ({
  AccountForm: ({ account }: { account: { name: string } }) => (
    <div data-testid="account-form">{account.name}</div>
  ),
}));

vi.mock('@akari/domain', async () => {
  const actual = await vi.importActual<typeof import('@akari/domain')>('@akari/domain');
  return { ...actual, deleteAccount: mocks.deleteAccount };
});

vi.mock('@akari/ui', async () => {
  const actual = await vi.importActual<typeof import('@akari/ui')>('@akari/ui');
  return { ...actual, useToast: () => ({ toast: mocks.toast }) };
});

import { AccountEditScreen } from '@web/components/pages/account-edit';

const account: Account = {
  id: 'acc-1',
  name: 'Cuenta diaria',
  type: 'personal',
  currency: 'EUR',
  initialBalanceMinor: 100000,
  bankId: 'other',
  includeInTotal: true,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

const movement: Movement = {
  id: 'mov-1',
  accountId: 'acc-1',
  type: 'expense',
  amountMinor: 1000,
  currency: 'EUR',
  date: '2026-11-01',
  concept: 'Café',
  category: 'Ocio',
  createdAt: '2026-11-01T00:00:00.000Z',
};

beforeEach(() => {
  mocks.account = account;
  mocks.movements = [];
  for (const fn of [mocks.deleteAccount, mocks.push, mocks.toast]) fn.mockReset();
  mocks.deleteAccount.mockResolvedValue(undefined);
});

describe('AccountEditScreen', () => {
  it('carga mientras no hay cuenta o movimientos', () => {
    mocks.account = undefined;
    const { rerender } = render(<AccountEditScreen accountId="acc-1" />);
    expect(screen.getByRole('status', { name: 'Cargando contenido' })).toBeInTheDocument();

    mocks.account = account;
    mocks.movements = undefined;
    rerender(<AccountEditScreen accountId="acc-1" />);
    expect(screen.getByRole('status', { name: 'Cargando contenido' })).toBeInTheDocument();
  });

  it('avisa si la cuenta ya no existe', () => {
    mocks.account = null;
    render(<AccountEditScreen accountId="acc-1" />);

    expect(screen.getByText('La cuenta no existe')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Volver al resumen' })).toHaveAttribute('href', '/');
  });

  it('muestra el formulario y elimina la cuenta vacía', async () => {
    const user = userEvent.setup();
    render(<AccountEditScreen accountId="acc-1" />);

    expect(screen.getByRole('heading', { name: 'Editar Cuenta diaria' })).toBeInTheDocument();
    expect(screen.getByTestId('account-form')).toHaveTextContent('Cuenta diaria');

    await user.click(screen.getByRole('button', { name: 'Eliminar cuenta' }));
    const dialog = await screen.findByRole('dialog');
    expect(dialog).toHaveTextContent('se eliminará de este navegador');

    await user.click(within(dialog).getByRole('button', { name: 'Eliminar cuenta' }));

    await waitFor(() =>
      expect(mocks.deleteAccount).toHaveBeenCalledWith({ name: 'repositories' }, 'acc-1'),
    );
    expect(mocks.toast).toHaveBeenCalledWith({ title: 'Cuenta eliminada', tone: 'success' });
    expect(mocks.push).toHaveBeenCalledWith('/');
  });

  it('bloquea el borrado si la cuenta tiene movimientos', async () => {
    mocks.movements = [movement];
    const user = userEvent.setup();
    render(<AccountEditScreen accountId="acc-1" />);

    await user.click(screen.getByRole('button', { name: 'Eliminar cuenta' }));
    const dialog = await screen.findByRole('dialog');
    expect(dialog).toHaveTextContent('No se puede eliminar mientras existan');
  });

  it('informa del error al eliminar y cierra la confirmación', async () => {
    mocks.deleteAccount.mockRejectedValue(new Error('Cuenta en uso'));
    const user = userEvent.setup();
    render(<AccountEditScreen accountId="acc-1" />);

    await user.click(screen.getByRole('button', { name: 'Eliminar cuenta' }));
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'Eliminar cuenta' }));

    await waitFor(() =>
      expect(mocks.toast).toHaveBeenCalledWith({
        title: 'No se ha podido eliminar',
        description: 'Cuenta en uso',
        tone: 'error',
      }),
    );
    expect(mocks.push).not.toHaveBeenCalled();
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });
});
