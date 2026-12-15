import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Overview } from '@akari/domain';

const state = vi.hoisted(() => ({ overview: undefined as Overview | undefined }));
const importSpy = vi.hoisted(() => vi.fn());

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), back: vi.fn(), refresh: vi.fn() }),
}));
vi.mock('@web/hooks', () => ({
  useOverview: () => state.overview,
  useSettings: () => ({ displayName: 'Ana' }),
  useCategoryColors: () => ({}),
}));
vi.mock('@web/components/category-breakdown', () => ({
  CategoryBreakdown: () => <div data-testid="breakdown" />,
}));
vi.mock('@web/components/category-budgets-panel', () => ({
  CategoryBudgetsPanel: () => <div data-testid="budgets" />,
}));
vi.mock('@web/components/stats-panel', () => ({
  StatsPanel: () => <div data-testid="stats" />,
}));
vi.mock('@web/components/groups-widget', () => ({
  GroupsWidget: () => <div data-testid="groups-widget" />,
}));
vi.mock('@web/components/balance-movements-widget', () => ({
  BalanceMovementsWidget: () => <div data-testid="widget" />,
}));
vi.mock('@web/components/upcoming-installments', () => ({
  UpcomingInstallments: () => <div data-testid="installments" />,
}));
vi.mock('@web/hooks/screens/use-movement-composer', () => ({
  useMovementComposer: () => () => {},
}));
vi.mock('@web/hooks/screens/use-import-csv', () => ({
  useImportCsv: () => importSpy,
}));
vi.mock('@web/components/page-title', () => ({ PageTitle: () => null }));
vi.mock('@web/components/page-header-responsive', () => ({
  PageHeaderResponsive: () => null,
}));

import { DashboardScreen } from '@web/components/pages/dashboard';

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
      {
        id: 'acc-2',
        name: 'Conjunta',
        type: 'joint',
        currency: 'EUR',
        initialBalanceMinor: 0,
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
    recurrences: [],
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
    balancesByAccount: {
      'acc-1': { currency: 'EUR', minor: 100000 },
      'acc-2': { currency: 'EUR', minor: 0 },
    },
  };
}

function stubMatchMedia(desktop: boolean) {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: desktop && query.includes('min-width: 1024px'),
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
}

beforeEach(() => {
  state.overview = overview(5000);
  stubMatchMedia(true);
});

class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}

vi.stubGlobal('ResizeObserver', ResizeObserverStub);

function classesOf(element: Element | null) {
  return element?.className ?? '';
}

describe('composición del dashboard', () => {
  it('ordena los bloques en móvil: saldo, panel con gráfico, accesos, cuentas, cuotas, grupos y estadísticas', () => {
    const { container } = render(<DashboardScreen />);
    const balance = container.querySelector('[data-hero="balance"]');
    const group = container.querySelector('[data-hero="balance-group"]');
    const quick = container.querySelector('[data-hero="quick"]');
    const accounts = container.querySelector('section[aria-labelledby="cuentas"]');
    const installments = container.querySelector('[data-hero="upcoming-slot"]');
    const groups = container.querySelector('section[aria-labelledby="grupos-widget"]');
    const stats = container.querySelector('section[aria-labelledby="estadisticas"]');

    expect(classesOf(balance)).toContain('order-1');
    expect(classesOf(group)).toContain('order-2');
    expect(classesOf(group)).toContain('flex-col');
    expect(classesOf(quick)).toContain('order-3');
    expect(classesOf(quick)).toContain('max-lg:mt-5.5');
    expect(classesOf(accounts)).toContain('order-4');
    expect(classesOf(installments)).toContain('order-5');
    expect(classesOf(groups)).toContain('order-6');
    expect(classesOf(stats)).toContain('order-7');
  });

  it('coloca la gráfica arriba y al fondo, el balance encima y los accesos debajo', () => {
    const { container } = render(<DashboardScreen />);
    const installments = container.querySelector('[data-hero="upcoming-slot"]');
    const chart = container.querySelector('[data-hero="month"]');
    const widget = screen.getByTestId('widget').parentElement;
    const group = container.querySelector('[data-hero="balance-group"]');
    const quick = container.querySelector('[data-hero="quick"]');
    const groups = container.querySelector('section[aria-labelledby="grupos-widget"]');
    const stats = container.querySelector('section[aria-labelledby="estadisticas"]');

    expect(classesOf(group)).toContain('lg:col-start-2');
    expect(classesOf(group)).toContain('lg:row-span-3');
    expect(classesOf(installments)).toContain('lg:col-start-1');
    expect(classesOf(installments)).toContain('lg:row-start-2');
    expect(classesOf(installments)).toContain('lg:row-span-3');
    expect(classesOf(chart)).toContain('lg:flex-1');
    expect(classesOf(chart)).toContain('lg:min-h-0');
    expect(classesOf(chart)).toContain('min-h-28');
    expect(classesOf(chart)).toContain('sm:min-h-40');
    expect(classesOf(chart)).not.toContain('lg:min-h-[200px]');
    // La gráfica no crea contexto de apilamiento: su detalle debe superar al widget.
    expect(classesOf(chart)).not.toContain('z-0');
    expect(classesOf(widget)).toContain('z-10');
    expect(classesOf(quick)).toContain('order-3');
    expect(classesOf(groups)).toContain('lg:col-start-2');
    expect(classesOf(groups)).toContain('lg:row-start-6');
    expect(classesOf(stats)).toContain('lg:col-start-1');
    expect(classesOf(stats)).toContain('lg:row-start-6');
  });

  it('renderiza los widgets de balance, grupos y estadísticas y las cuentas', () => {
    render(<DashboardScreen />);
    expect(screen.getByTestId('widget')).toBeInTheDocument();
    expect(screen.getByTestId('groups-widget')).toBeInTheDocument();
    expect(screen.getByTestId('stats')).toBeInTheDocument();
    expect(screen.getByRole('list', { name: 'Cuentas del dispositivo' })).toBeInTheDocument();
    expect(screen.getAllByRole('listitem')).toHaveLength(2);
  });

  it('deja las cuentas sin contenedor, sin cabecera y sin paginado en móvil', () => {
    stubMatchMedia(false);
    const { container } = render(<DashboardScreen />);
    const panel = container.querySelector('[data-panel="accounts"]');
    expect(classesOf(panel)).toContain('lg:bg-surface-default');
    expect(classesOf(panel)).not.toMatch(/(^|\s)bg-surface-default($|\s)/);

    const heading = screen.getByRole('heading', { name: /^Cuentas/ });
    const header = heading.closest('.hidden');
    expect(classesOf(header)).toContain('hidden');
    expect(classesOf(header)).toContain('lg:block');
    expect(screen.queryByRole('group', { name: 'Cuentas en carrusel' })).toBeNull();

    // El carrusel sangra hasta el borde del viewport y alinea las tarjetas con
    // el relleno del contenido mediante scroll-padding.
    const list = screen.getByRole('list', { name: 'Cuentas del dispositivo' });
    expect(classesOf(list)).toContain('-mx-5');
    expect(classesOf(list)).toContain('px-5');
    expect(classesOf(list)).toContain('scroll-px-5');

    const card = container.querySelector('a[data-account]');
    expect(classesOf(card)).toContain('bg-surface-default');
    expect(classesOf(card)).toContain('lg:bg-surface-sunken');
  });

  it('no incluye el acceso retirado en los accesos rápidos', () => {
    render(<DashboardScreen />);
    expect(screen.queryByRole('link', { name: /Preguntas/ })).toBeNull();
    expect(screen.getByRole('button', { name: 'Nueva cuenta' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Importar movimientos' })).toBeInTheDocument();
  });

  it('ofrece importar movimientos cuando hay cuentas', () => {
    render(<DashboardScreen />);
    expect(screen.getAllByRole('button', { name: 'Importar movimientos' }).length).toBeGreaterThan(0);
  });

  it('abre la importación desde el resumen', () => {
    importSpy.mockClear();
    render(<DashboardScreen />);
    fireEvent.click(screen.getAllByRole('button', { name: 'Importar movimientos' })[0]!);
    expect(importSpy).toHaveBeenCalledWith({ accountId: 'acc-1' });
  });

  it('no ofrece importar movimientos cuando no hay cuentas', () => {
    state.overview = {
      ...overview(0),
      accounts: [],
      totalBalances: [],
      recentMovements: [],
      movementCount: 0,
    };
    render(<DashboardScreen />);
    expect(screen.queryByRole('button', { name: 'Importar movimientos' })).not.toBeInTheDocument();
  });

  it('mantiene la tarjeta de próximas cuotas cuando no hay planes', () => {
    state.overview = { ...overview(5000), installments: [] };
    render(<DashboardScreen />);
    expect(screen.getByTestId('installments')).toBeInTheDocument();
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
});
