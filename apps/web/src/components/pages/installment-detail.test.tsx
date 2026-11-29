'use client';

import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { Account, InstallmentPlan } from '@akari/domain';

const push = vi.fn();
const remove = vi.fn().mockResolvedValue(undefined);
const put = vi.fn().mockResolvedValue(undefined);

vi.mock('../hooks', () => ({
  useInstallmentDetail: () => state.detail,
  useSettings: () => undefined,
}));
vi.mock('../providers', () => ({
  useData: () => ({
    repositories: {
      installments: { get: async () => state.detail?.plan, put, delete: remove },
    },
  }),
}));
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push, back: vi.fn() }),
  usePathname: () => '/cuotas/plan-1',
}));
vi.mock('@akari/ui', async () => {
  const actual = await vi.importActual<typeof import('@akari/ui')>('@akari/ui');
  return { ...actual, useToast: () => ({ toast: vi.fn() }) };
});
vi.mock('next/link', () => ({
  default: ({ href, children, ...props }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

import { InstallmentDetailScreen } from './installment-detail';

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

const state: { detail: { plan: InstallmentPlan; account: Account } | null } = {
  detail: { plan, account },
};

describe('InstallmentDetailScreen', () => {
  it('muestra el importe de la cuota y el progreso del plan', () => {
    render(<InstallmentDetailScreen planId="plan-1" />);

    expect(screen.getByRole('heading', { name: 'Portátil' })).not.toBeNull();
    expect(screen.getAllByText('100,00 €').length).toBeGreaterThan(0);
    expect(screen.getAllByText('3 de 12').length).toBeGreaterThan(0);
    expect(screen.getByRole('link', { name: 'Cuenta diaria' }).getAttribute('href')).toBe(
      '/cuentas/acc-1',
    );
  });

  it('cambia la primera cuota desde el calendario', async () => {
    const user = userEvent.setup();
    render(<InstallmentDetailScreen planId="plan-1" />);

    await user.click(screen.getByRole('button', { name: 'Cambiar fecha' }));
    const dialog = screen.getByRole('dialog', { name: 'Cambiar fecha base' });
    expect(dialog).toHaveTextContent('Primera cuota');
    await user.click(within(dialog).getByRole('button', { name: 'Guardar fecha' }));

    expect(put).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'plan-1', firstDueDate: plan.firstDueDate }),
    );
  });

  it('elimina el plan tras confirmar y vuelve a pagos', async () => {
    const user = userEvent.setup();
    render(<InstallmentDetailScreen planId="plan-1" />);

    await user.click(screen.getByRole('button', { name: 'Eliminar plan' }));
    const dialog = screen.getByRole('dialog', { name: 'Eliminar plan' });
    await user.click(within(dialog).getByRole('button', { name: 'Eliminar plan' }));

    expect(remove).toHaveBeenCalledWith('plan-1');
    expect(push).toHaveBeenCalledWith('/pagos');
  });
});
