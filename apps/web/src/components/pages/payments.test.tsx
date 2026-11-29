'use client';

import { render, screen, within } from '@testing-library/react';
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
  useMovements: () => [],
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

    await user.click(screen.getByRole('tab', { name: 'Recurrentes' }));
    expect(screen.getByText('Vídeo')).not.toBeNull();
    expect(screen.queryByText('Portátil')).toBeNull();

    await user.click(screen.getByRole('tab', { name: 'A plazos' }));
    expect(screen.getByText('Portátil')).not.toBeNull();
    expect(screen.queryByText('Vídeo')).toBeNull();
  });

  it('muestra el calendario con los pagos marcados por estado', () => {
    load();
    render(<PaymentsScreen />);

    const panel = document.querySelector('[data-payments-calendar]');
    expect(panel).not.toBeNull();
    const day = within(panel as HTMLElement).getByRole('button', {
      name: /15 nov 2026, 100,00/,
    });
    expect(day.className).toContain('bg-status-positive-soft');
  });

  it('resume el compromiso mensual sin contar pausadas', () => {
    load();
    render(<PaymentsScreen />);

    expect(screen.getByText('Compromiso mensual')).not.toBeNull();
    const hero = document.querySelector('[data-hero="payments"]');
    expect(hero?.textContent?.replace(/\u00a0/g, ' ')).toContain('112,99 €');
    expect(screen.queryByText(/recurrentes activas/)).toBeNull();
    expect(screen.queryByText(/Ingresos recurrentes/)).toBeNull();
  });

  it('mantiene los planes finalizados en un grupo aparte sin contarlos', () => {
    load({
      recurrences: [],
      plans: [{ ...plan, concept: 'Coche', finishedAt: '2026-11-20' }],
    });
    render(<PaymentsScreen />);

    expect(screen.getByRole('heading', { name: 'Finalizados' })).not.toBeNull();
    expect(screen.getByText('Coche')).not.toBeNull();
    expect(screen.getByText('Finalizado')).not.toBeNull();
    expect(screen.getByText('—')).not.toBeNull();
  });

  it('muestra estados vacíos con su acción', () => {
    load({ recurrences: [], plans: [] });
    render(<PaymentsScreen />);

    expect(screen.getByText('Todavía no hay pagos programados')).not.toBeNull();
    expect(screen.getByRole('button', { name: 'Añadir un pago' })).not.toBeNull();
  });
});
