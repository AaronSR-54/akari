'use client';

import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { Account, InstallmentPlan } from '@akari/domain';

const push = vi.fn();
const remove = vi.fn().mockResolvedValue(undefined);
const put = vi.fn().mockResolvedValue(undefined);
const movementPut = vi.fn().mockResolvedValue(undefined);

vi.mock('@web/components/hooks', () => ({
  useInstallmentDetail: () => state.detail,
  useAccounts: () => (state.detail ? [state.detail.account] : []),
  useSettings: () => undefined,
}));
vi.mock('@web/components/providers', () => ({
  useData: () => ({
    repositories: {
      installments: { get: async () => state.detail?.plan, put, delete: remove },
      movements: { put: movementPut },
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

import { InstallmentDetailScreen } from '@web/components/pages/installment-detail';
import { appTodayKey } from '@web/lib/clock';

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
    expect(screen.getByRole('button', { name: 'Registrar cuota' })).not.toBeNull();
    expect(screen.getByRole('link', { name: 'Cuenta diaria' }).getAttribute('href')).toBe(
      '/cuentas/acc-1',
    );
  });

  it('registra la siguiente cuota desde el detalle', async () => {
    const user = userEvent.setup();
    state.detail = { plan, account };
    movementPut.mockClear();
    put.mockClear();
    render(<InstallmentDetailScreen planId="plan-1" />);

    await user.click(screen.getByRole('button', { name: 'Registrar cuota' }));

    const dialog = screen.getByRole('dialog', { name: 'Registrar cuota' });
    expect(dialog).toHaveTextContent(/100,00 €/);
    expect(dialog).toHaveTextContent(/15 de febrero de 2027/);
    expect(movementPut).not.toHaveBeenCalled();

    await user.click(within(dialog).getByRole('button', { name: 'Registrar cuota' }));

    await waitFor(() => expect(movementPut).toHaveBeenCalledTimes(1));
    expect(movementPut).toHaveBeenCalledWith(
      expect.objectContaining({
        accountId: 'acc-1',
        installmentPlanId: 'plan-1',
        type: 'expense',
        date: appTodayKey(),
      }),
    );
    expect(put).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'plan-1', paidInstallments: plan.paidInstallments + 1 }),
    );
  });

  it('permite imputar la cuota a su fecha de vencimiento', async () => {
    const user = userEvent.setup();
    state.detail = { plan, account };
    movementPut.mockClear();
    put.mockClear();
    render(<InstallmentDetailScreen planId="plan-1" />);

    await user.click(screen.getByRole('button', { name: 'Registrar cuota' }));
    const dialog = screen.getByRole('dialog', { name: 'Registrar cuota' });
    await user.click(within(dialog).getByRole('tab', { name: /Fecha cuota/ }));
    await user.click(within(dialog).getByRole('button', { name: 'Registrar cuota' }));

    await waitFor(() => expect(movementPut).toHaveBeenCalledTimes(1));
    expect(movementPut).toHaveBeenCalledWith(
      expect.objectContaining({ installmentPlanId: 'plan-1', date: '2027-02-15' }),
    );
  });

  it('solo muestra Editar en la cabecera y abre la modal de edición', async () => {
    const user = userEvent.setup();
    state.detail = { plan, account };
    render(<InstallmentDetailScreen planId="plan-1" />);

    expect(screen.queryByRole('button', { name: 'Marcar como finalizado' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Eliminar plan' })).toBeNull();

    await user.click(screen.getByRole('button', { name: 'Editar' }));
    const dialog = screen.getByRole('dialog', { name: 'Editar plan de plazos' });
    expect(within(dialog).getByLabelText(/Concepto/)).toHaveValue('Portátil');
    expect(within(dialog).getByRole('button', { name: 'Finalizar plan' })).not.toBeNull();
    expect(within(dialog).getByRole('button', { name: 'Eliminar plan' })).not.toBeNull();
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

  it('marca el plan como finalizado y conserva sus datos', async () => {
    const user = userEvent.setup();
    render(<InstallmentDetailScreen planId="plan-1" />);

    await user.click(screen.getByRole('button', { name: 'Editar' }));
    const editDialog = screen.getByRole('dialog', { name: 'Editar plan de plazos' });
    await user.click(within(editDialog).getByRole('button', { name: 'Finalizar plan' }));
    const dialog = screen.getByRole('dialog', { name: 'Marcar plan como finalizado' });
    await user.click(within(dialog).getByRole('button', { name: 'Marcar como finalizado' }));

    expect(put).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'plan-1', finishedAt: appTodayKey() }),
    );
  });

  it('reactiva un plan finalizado', async () => {
    const user = userEvent.setup();
    put.mockClear();
    state.detail = { plan: { ...plan, finishedAt: '2026-11-20' }, account };
    render(<InstallmentDetailScreen planId="plan-1" />);

    await user.click(screen.getByRole('button', { name: 'Reactivar' }));

    expect(put).toHaveBeenCalledTimes(1);
    expect(put.mock.calls[0]?.[0]).not.toHaveProperty('finishedAt');
  });

  it('exige escribir eliminar antes de borrar el plan', async () => {
    const user = userEvent.setup();
    state.detail = { plan, account };
    remove.mockClear();
    push.mockClear();
    render(<InstallmentDetailScreen planId="plan-1" />);

    await user.click(screen.getByRole('button', { name: 'Editar' }));
    const editDialog = screen.getByRole('dialog', { name: 'Editar plan de plazos' });
    await user.click(within(editDialog).getByRole('button', { name: 'Eliminar plan' }));
    const dialog = screen.getByRole('dialog', { name: 'Eliminar plan' });
    const confirm = within(dialog).getByRole('button', { name: 'Eliminar plan' });
    expect(confirm.hasAttribute('disabled')).toBe(true);

    await user.type(within(dialog).getByLabelText('Escribe «eliminar» para confirmar'), 'eliminar');
    await user.click(confirm);

    expect(remove).toHaveBeenCalledWith('plan-1');
    expect(push).toHaveBeenCalledWith('/pagos');
  });

  it('muestra la entrada y el pago final y usa los importes reales', () => {
    const custom = {
      ...plan,
      downPaymentMinor: 30000,
      finalPaymentMinor: 40000,
      principalMinor: 100000,
    };
    state.detail = { plan: custom, account };
    render(<InstallmentDetailScreen planId="plan-1" />);

    expect(screen.getByText('Entrada')).not.toBeNull();
    expect(screen.getByText('Pago final')).not.toBeNull();
    expect(screen.getByText('Intereses')).not.toBeNull();
    expect(screen.getAllByText('300,00 €').length).toBeGreaterThan(0);
    expect(screen.getAllByText('400,00 €').length).toBeGreaterThan(0);
    expect(screen.getAllByText(/200,00 €/).length).toBeGreaterThan(0);
    expect(screen.getAllByText('50,00 €').length).toBeGreaterThan(0);
    expect(screen.getByText('3 de 12')).not.toBeNull();
  });
});
