'use client';

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Account, Movement } from '@akari/domain';

const push = vi.fn();
const put = vi.fn().mockResolvedValue(undefined);
const remove = vi.fn().mockResolvedValue(undefined);

const account: Account = {
  id: 'acc-1',
  name: 'Cuenta diaria',
  type: 'personal',
  currency: 'EUR',
  initialBalanceMinor: 100000,
  includeInTotal: true,
  createdAt: '2026-11-01T00:00:00.000Z',
  updatedAt: '2026-11-01T00:00:00.000Z',
};

const movement: Movement = {
  id: 'mov-2',
  accountId: 'acc-1',
  type: 'expense',
  amountMinor: 2500,
  currency: 'EUR',
  date: '2026-11-10',
  concept: 'Cena',
  category: 'Ocio',
  note: 'Con Marta',
  createdAt: '2026-11-10T09:00:00.000Z',
};

const movements: Movement[] = [
  {
    id: 'mov-1',
    accountId: 'acc-1',
    type: 'expense',
    amountMinor: 1000,
    currency: 'EUR',
    date: '2026-11-09',
    concept: 'Café',
    category: 'Ocio',
    createdAt: '2026-11-09T09:00:00.000Z',
  },
  movement,
  {
    id: 'mov-3',
    accountId: 'acc-1',
    type: 'expense',
    amountMinor: 500,
    currency: 'EUR',
    date: '2026-11-10',
    concept: 'Pan',
    category: 'Alimentación',
    createdAt: '2026-11-10T10:00:00.000Z',
  },
];

const state: {
  movement: Movement | null | undefined;
  movements: Movement[];
  account: Account | null | undefined;
  recurrences: unknown[];
  plans: unknown[];
  budgets: unknown;
} = {
  movement,
  movements,
  account,
  recurrences: [],
  plans: [],
  budgets: undefined,
};

vi.mock('@web/hooks', () => ({
  useMovement: () => state.movement,
  useMovements: () => state.movements,
  useAccount: () => state.account,
  useAccounts: () => [account],
  useGroupExpense: () => null,
  useGroup: () => null,
  useRecurrences: () => state.recurrences,
  useInstallments: () => state.plans,
  useCategoryBudgets: () => state.budgets,
  useCategoryColors: () => ({ Ocio: '#f97316' }),
  useCategories: () => [],
  useSettings: () => undefined,
}));
vi.mock('@web/components/providers', () => ({
  useData: () => ({
    repositories: {
      movements: {
        get: async () => state.movement,
        put,
        delete: remove,
      },
    },
  }),
}));
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push, back: vi.fn() }),
  usePathname: () => '/movimientos/mov-2',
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

import { MovementDetailScreen } from '@web/components/pages/movement-detail';

beforeEach(() => {
  push.mockClear();
  put.mockClear();
  remove.mockClear();
  state.movement = movement;
  state.movements = movements;
  state.account = account;
  state.recurrences = [];
  state.plans = [];
  state.budgets = undefined;
});

describe('MovementDetailScreen', () => {
  it('muestra los datos completos con fecha completa y saldo tras el movimiento', () => {
    render(<MovementDetailScreen movementId="mov-2" />);

    expect(screen.getAllByText('Cena').length).toBeGreaterThan(0);
    expect(screen.getAllByText(/25,00/).length).toBeGreaterThan(0);
    expect(screen.getAllByText('10 de noviembre de 2026').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Ocio').length).toBeGreaterThan(0);
    expect(screen.getByText('Con Marta')).not.toBeNull();
    expect(screen.getByText('Saldo antes')).not.toBeNull();
    expect(screen.getByText('Saldo después')).not.toBeNull();
    expect(screen.getByText(/965,00/)).not.toBeNull();
    expect(screen.getByText('Ese día')).not.toBeNull();
    expect(screen.getAllByText('Pan').length).toBeGreaterThan(0);
    expect(screen.getByText('Gasto de Ocio en el mes')).not.toBeNull();
    expect(screen.getByText('88 %')).not.toBeNull();
    expect(screen.getByRole('link', { name: 'Cuenta diaria' }).getAttribute('href')).toBe(
      '/cuentas/acc-1',
    );
  });

  it('abre la modal de edición sin salir de la página', async () => {
    const user = userEvent.setup();
    render(<MovementDetailScreen movementId="mov-2" />);

    await user.click(screen.getByRole('button', { name: 'Editar' }));

    expect(screen.getByRole('dialog', { name: 'Editar movimiento' })).not.toBeNull();
    expect(screen.getByRole('button', { name: 'Guardar' })).not.toBeNull();
  });

  it('elimina con confirmación en la página y vuelve al listado', async () => {
    const user = userEvent.setup();
    render(<MovementDetailScreen movementId="mov-2" />);

    await user.click(screen.getByRole('button', { name: 'Eliminar' }));
    expect(screen.getByRole('heading', { name: 'Eliminar movimiento' })).not.toBeNull();

    await user.click(screen.getByRole('button', { name: 'Eliminar movimiento' }));

    expect(remove).toHaveBeenCalledWith('mov-2');
    expect(push).toHaveBeenCalledWith('/movimientos');
  });

  it('un movimiento suelto solo marca su fecha en el calendario', () => {
    render(<MovementDetailScreen movementId="mov-2" />);

    const otherDay = document.querySelector('[data-day="2026-11-09"]');
    expect(otherDay?.getAttribute('aria-label')).toBe('09 nov 2026');
    const hollow = otherDay?.closest('[data-calendar-filter]');
    expect(hollow?.className).toContain('bg-surface-sunken');
    expect(hollow?.className).toContain('p-2.5');
  });

  it('un movimiento de un plan marca el calendario con los movimientos de la cuenta', () => {
    state.movement = { ...movement, installmentPlanId: 'plan-1' };
    render(<MovementDetailScreen movementId="mov-2" />);

    const otherDay = document.querySelector('[data-day="2026-11-09"]');
    expect(otherDay?.getAttribute('aria-label')).toContain('10');
  });

  it('muestra la cuota del plan y su pendiente', () => {
    state.movement = {
      ...movement,
      installmentPlanId: 'plan-1',
      amountMinor: 10000,
    };
    state.plans = [
      {
        id: 'plan-1',
        accountId: 'acc-1',
        concept: 'Portátil',
        totalMinor: 30000,
        currency: 'EUR',
        installments: 3,
        paidInstallments: 1,
        firstDueDate: '2026-11-10',
        frequency: 'monthly',
        createdAt: '2026-11-01T00:00:00.000Z',
      },
    ];
    render(<MovementDetailScreen movementId="mov-2" />);

    expect(screen.getByText('Cuota')).not.toBeNull();
    expect(screen.getByText('1 de 3')).not.toBeNull();
    expect(screen.getByText('Pendiente del plan')).not.toBeNull();
    expect(screen.getByText(/200,00/)).not.toBeNull();
  });

  it('enlaza los vínculos del movimiento', () => {
    state.movement = { ...movement, recurrenceId: 'rec-1', installmentPlanId: 'plan-1' };
    render(<MovementDetailScreen movementId="mov-2" />);

    expect(screen.getByRole('link', { name: 'Ver recurrencia' }).getAttribute('href')).toBe(
      '/recurrentes/rec-1',
    );
    expect(screen.getByRole('link', { name: 'Ver plan' }).getAttribute('href')).toBe(
      '/cuotas/plan-1',
    );
  });

  it('muestra un estado de no encontrado', () => {
    state.movement = null;
    render(<MovementDetailScreen movementId="mov-x" />);

    expect(screen.getByText('El movimiento no existe')).not.toBeNull();
    expect(screen.getByRole('link', { name: 'Volver a movimientos' }).getAttribute('href')).toBe(
      '/movimientos',
    );
  });
});
