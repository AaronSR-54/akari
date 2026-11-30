import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Overview } from '@akari/domain';

const state = vi.hoisted(() => ({ overview: undefined as Overview | undefined }));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), back: vi.fn(), refresh: vi.fn() }),
}));
vi.mock('../../components/hooks', () => ({
  useOverview: () => state.overview,
  useSettings: () => ({ displayName: 'Ana' }),
  useCategoryColors: () => ({}),
}));
vi.mock('../../components/category-breakdown', () => ({
  CategoryBreakdown: () => <div data-testid="breakdown" />,
}));
vi.mock('../../components/category-budgets-panel', () => ({
  CategoryBudgetsPanel: () => <div data-testid="budgets" />,
}));
vi.mock('../../components/upcoming-installments', () => ({
  UpcomingInstallments: () => <div data-testid="installments" />,
}));
vi.mock('../../components/movement-detail-dialog', () => ({
  MovementDetailDialog: () => null,
}));
vi.mock('../../components/movement-composer', () => ({
  useMovementComposer: () => () => {},
}));
vi.mock('../../components/page-title', () => ({ PageTitle: () => null }));
vi.mock('../../components/page-header-responsive', () => ({
  PageHeaderResponsive: () => null,
}));

import { DashboardScreen } from './dashboard';

function overview(expenseMinor: number): Overview {
  return {
    accounts: [
      {
        id: 'acc-1',
        name: 'Diaria',
        type: 'personal',
        currency: 'EUR',
        initialBalanceMinor: 100000,
        includeInTotal: true,
        createdAt: '2026-11-01T00:00:00.000Z',
        updatedAt: '2026-11-01T00:00:00.000Z',
      },
    ],
    totalBalances: [{ currency: 'EUR', minor: 100000 }],
    projections: [],
    month: {
      month: '2026-11',
      currency: 'EUR',
      openingDate: '2026-10-31',
      daysInMonth: 30,
      elapsedDays: 18,
      openingBalanceMinor: 100000,
      expenseMinor,
      incomeMinor: 0,
      netMinor: -expenseMinor,
      count: 1,
      days: [],
      estimate: {
        estimateMinor: null,
        dailyAverageMinor: null,
        remainingDays: 12,
        monthsWithData: 0,
      },
    },
    upcoming: [],
    installments: [
      {
        id: 'plan-1',
        accountId: 'acc-1',
        concept: 'Móvil',
        totalMinor: 80000,
        currency: 'EUR',
        installments: 8,
        paidInstallments: 4,
        firstDueDate: '2026-09-29',
        frequency: 'monthly',
        createdAt: '2026-09-01T00:00:00.000Z',
      },
    ],
    recentMovements: [],
    movementCount: 1,
    dailyExpenses: [],
    balancesByAccount: { 'acc-1': { currency: 'EUR', minor: 100000 } },
  };
}

beforeEach(() => {
  state.overview = overview(5000);
});

class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}

vi.stubGlobal('ResizeObserver', ResizeObserverStub);

describe('sección de categorías del dashboard', () => {
  it('coloca el desglose junto a próximas cuotas y los límites debajo', () => {
    render(<DashboardScreen />);
    expect(screen.getByRole('region', { name: 'Gasto por categoría y próximas cuotas' })).toBeInTheDocument();
    const breakdown = screen.getByTestId('breakdown');
    const budgets = screen.getByTestId('budgets');
    expect(breakdown.compareDocumentPosition(budgets) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('mantiene el desglose sin gastos para poder configurar categorías', () => {
    state.overview = overview(0);
    render(<DashboardScreen />);
    expect(screen.getByTestId('breakdown')).toBeInTheDocument();
    expect(screen.getByTestId('budgets')).toBeInTheDocument();
  });

  it('muestra cero en la divisa principal cuando ninguna cuenta aporta al total', () => {
    const data = overview(0);
    data.totalBalances = [];
    state.overview = data;

    render(<DashboardScreen />);

    const balance = screen.getByText(/Saldo actual/).closest('[data-hero="balance"]');
    expect(balance?.textContent).toMatch(/0,00/);
    expect(balance?.textContent).not.toContain('—');
  });

  it('enlaza con el planificador desde el resumen', () => {
    render(<DashboardScreen />);

    const links = screen.getAllByRole('link', { name: 'Planificador' });
    expect(links.length).toBeGreaterThan(0);
    expect(links.every((link) => link.getAttribute('href') === '/planificador')).toBe(true);
  });
});
