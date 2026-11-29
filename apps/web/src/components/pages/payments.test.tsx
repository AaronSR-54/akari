'use client';

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { Account, InstallmentPlan, Recurrence } from '@akari/domain';

const state = {
  accounts: [] as Account[] | undefined,
  recurrences: [] as Recurrence[] | undefined,
  plans: [] as InstallmentPlan[] | undefined,
};

vi.mock('../hooks', () => ({
  useAccounts: () => state.accounts,
  useRecurrences: () => state.recurrences,
  useInstallments: () => state.plans,
  useCategoryColors: () => ({ Suscripciones: '#f97316' }),
  useSettings: () => undefined,
}));
vi.mock('../providers', () => ({
  useData: () => ({ repositories: {} }),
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

import { PaymentsScreen } from './payments';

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

const paused: Recurrence = {
  ...recurrence,
  id: 'rec-2',
  concept: 'Gimnasio',
  paused: true,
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

function load(overrides: Partial<typeof state> = {}) {
  state.accounts = [account];
  state.recurrences = [recurrence, paused];
  state.plans = [plan];
  Object.assign(state, overrides);
}

describe('PaymentsScreen', () => {
  it('reúne recurrentes y plazos por fecha y enlaza cada fila con su detalle', () => {
    load();
    render(<PaymentsScreen />);

    expect(screen.getByText('Vídeo')).not.toBeNull();
    expect(screen.getByText('Gimnasio')).not.toBeNull();
    expect(screen.getByText('Portátil')).not.toBeNull();
    expect(screen.getByText('Pausada')).not.toBeNull();
    expect(screen.getByText('Diciembre de 2026')).not.toBeNull();
    expect(screen.getByText('Febrero de 2027')).not.toBeNull();
    expect(
      screen.getByRole('link', { name: 'Ver detalle de Vídeo' }).getAttribute('href'),
    ).toBe('/recurrentes/rec-1');
    expect(
      screen.getByRole('link', { name: 'Ver detalle de Portátil' }).getAttribute('href'),
    ).toBe('/cuotas/plan-1');
    expect(screen.queryByRole('button', { name: /Pausar|Editar|Finalizar|Eliminar/ })).toBeNull();
  });

  it('filtra por recurrentes y por pagos a plazos', async () => {
    const user = userEvent.setup();
    load();
    render(<PaymentsScreen />);

    await user.click(screen.getByRole('button', { name: /^Recurrentes ·/ }));
    expect(screen.getByText('Vídeo')).not.toBeNull();
    expect(screen.queryByText('Portátil')).toBeNull();

    await user.click(screen.getByRole('button', { name: /^A plazos ·/ }));
    expect(screen.getByText('Portátil')).not.toBeNull();
    expect(screen.queryByText('Vídeo')).toBeNull();
  });

  it('resume el compromiso mensual sin contar pausadas', () => {
    load();
    render(<PaymentsScreen />);

    expect(screen.getByText('Compromiso mensual')).not.toBeNull();
    expect(screen.getByText('112,99 €')).not.toBeNull();
    expect(screen.getByText(/1 recurrente activa/)).not.toBeNull();
    expect(screen.getByText(/1 plan en curso/)).not.toBeNull();
    expect(screen.getByText(/1 en pausa/)).not.toBeNull();
  });

  it('muestra estados vacíos con su acción', () => {
    load({ recurrences: [], plans: [] });
    render(<PaymentsScreen />);

    expect(screen.getByText('Todavía no hay pagos programados')).not.toBeNull();
    expect(screen.getByRole('button', { name: 'Añadir un pago' })).not.toBeNull();
  });
});
