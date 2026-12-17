'use client';

import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Account, InstallmentPlan, Movement, Recurrence } from '@akari/domain';

const summaryMovements = vi.hoisted(() => [] as Movement[]);

const base = {
  currency: 'EUR',
  initialBalanceMinor: 1000,
  includeInTotal: true,
  createdAt: '2026-11-01T00:00:00.000Z',
  updatedAt: '2026-11-01T00:00:00.000Z',
};

const account: Account = {
  ...base,
  id: 'acc-1',
  name: 'Cuenta diaria',
  type: 'personal',
};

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
  createdAt: '2026-11-01T00:00:00.000Z',
};

const plan: InstallmentPlan = {
  id: 'plan-1',
  accountId: 'acc-1',
  concept: 'Portátil',
  totalMinor: 120000,
  currency: 'EUR',
  installments: 12,
  paidInstallments: 3,
  firstDueDate: '2026-11-15',
  frequency: 'monthly',
  createdAt: '2026-11-01T00:00:00.000Z',
};

vi.mock('@web/hooks', () => ({
  useAccountSummary: () => ({
    account,
    movements: summaryMovements,
    plans: [plan],
    recurrences: [recurrence],
    projected: { minor: 1000, currency: 'EUR' },
  }),
  useAccounts: () => [account],
  useOverview: () => undefined,
  useRecurrences: () => [recurrence],
  useMovement: () => null,
  useAccount: () => null,
  useCategoryColors: () => ({}),
  useGroupExpense: () => null,
  useSettings: () => undefined,
}));
vi.mock('@web/components/providers', () => ({
  useData: () => ({ repositories: {} }),
}));
vi.mock('@web/hooks/screens/use-movement-composer', () => ({
  useMovementComposer: () => vi.fn(),
}));
vi.mock('@web/components/account-dialog', () => ({
  AccountDialog: ({
    open,
    account: dialogAccount,
    currentBalanceMinor,
    onDelete,
  }: {
    open: boolean;
    account?: Account;
    currentBalanceMinor?: number;
    onDelete?: () => void;
  }) =>
    open ? (
      <div data-testid="account-dialog" data-balance={currentBalanceMinor}>
        {dialogAccount ? 'Editar cuenta' : 'Nueva cuenta'}
        {onDelete ? (
          <button type="button" onClick={onDelete}>
            Eliminar cuenta
          </button>
        ) : null}
      </div>
    ) : null,
}));
vi.mock('@akari/ui', async () => {
  const actual = await vi.importActual<typeof import('@akari/ui')>('@akari/ui');
  return { ...actual, useToast: () => ({ toast: vi.fn() }) };
});
vi.mock('next/navigation', () => ({
  usePathname: () => '/cuentas/acc-1',
  useRouter: () => ({ push: vi.fn() }),
}));
vi.mock('next/link', () => ({
  default: ({ href, children, ...props }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

import { AccountDetailScreen } from '@web/components/pages/account-detail';

beforeEach(() => {
  summaryMovements.length = 0;
});

describe('AccountDetailScreen', () => {
  it('enlaza los paneles de plazos y recurrentes con el panel de pagos', () => {
    render(<AccountDetailScreen accountId="acc-1" />);

    const links = screen
      .getAllByRole('link', { name: /Ver (planes|recurrentes)/ })
      .filter((link) => link.getAttribute('href') === '/pagos');
    expect(links).toHaveLength(2);
    expect(screen.getByText('Vídeo')).not.toBeNull();
  });

  it('abre la edición en modal con el saldo actual y confirma el borrado desde el detalle', async () => {
    render(<AccountDetailScreen accountId="acc-1" />);

    fireEvent.click(screen.getByRole('button', { name: 'Editar' }));
    expect(await screen.findByTestId('account-dialog')).toHaveTextContent('Editar cuenta');
    expect(screen.getByTestId('account-dialog')).toHaveAttribute('data-balance', '1000');

    fireEvent.click(screen.getByRole('button', { name: 'Eliminar cuenta' }));
    const confirm = await screen.findByRole('dialog', { name: 'Eliminar cuenta' });
    expect(confirm).toHaveTextContent('se eliminará de este navegador');
  });

  it('bloquea el borrado desde la confirmación si la cuenta tiene movimientos', async () => {
    summaryMovements.push({
      id: 'mov-1',
      accountId: 'acc-1',
      type: 'expense',
      amountMinor: 1000,
      currency: 'EUR',
      date: '2026-11-01',
      concept: 'Café',
      category: 'Ocio',
      createdAt: '2026-11-01T00:00:00.000Z',
    } as Movement);
    render(<AccountDetailScreen accountId="acc-1" />);

    fireEvent.click(screen.getByRole('button', { name: 'Editar' }));
    fireEvent.click(screen.getByRole('button', { name: 'Eliminar cuenta' }));
    const confirm = await screen.findByRole('dialog', { name: 'Eliminar cuenta' });
    expect(confirm).toHaveTextContent('No se puede eliminar mientras existan');
  });
});
