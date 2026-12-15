import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const state = vi.hoisted(() => ({
  accounts: [] as unknown[],
  movements: [] as unknown[],
  mobile: false,
  compactBalance: false,
  visibleDate: null as string | null,
  searchParams: '',
  push: vi.fn(),
  openMovement: vi.fn(),
  openImport: vi.fn(),
  downloadCsv: vi.fn(),
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: state.push }),
  useSearchParams: () => new URLSearchParams(state.searchParams),
}));

vi.mock('@web/hooks', () => ({
  useAccounts: () => state.accounts,
  useMovements: () => state.movements,
  useSettings: () => ({ primaryCurrency: 'EUR' }),
  useCategories: () => [],
  useCategoryColors: () => ({}),
}));

vi.mock('@web/hooks/screens/use-movement-composer', () => ({
  useMovementComposer: () => state.openMovement,
}));

vi.mock('@web/hooks/screens/use-import-csv', () => ({
  useImportCsv: () => state.openImport,
}));

vi.mock('@web/hooks/layout/use-movements-scroll', () => ({
  useMovementsScroll: () => ({
    compactBalance: state.compactBalance,
    visibleDate: state.visibleDate,
  }),
}));

vi.mock('@web/lib/csv', async () => {
  const actual = await vi.importActual<typeof import('@web/lib/csv')>('@web/lib/csv');
  return { ...actual, downloadCsv: state.downloadCsv };
});

vi.mock('@akari/ui', async () => {
  const actual = await vi.importActual<typeof import('@akari/ui')>('@akari/ui');
  return { ...actual, useMediaQuery: () => state.mobile };
});

import { MovementsScreen } from '@web/components/pages/movements';

const base = {
  currency: 'EUR',
  includeInTotal: true,
  createdAt: '2026-11-01T00:00:00.000Z',
  updatedAt: '2026-11-01T00:00:00.000Z',
  type: 'personal',
};

const account = { ...base, id: 'acc-1', name: 'Cuenta diaria', initialBalanceMinor: 100000 };
const secondAccount = {
  ...base,
  id: 'acc-2',
  name: 'Cuenta compartida',
  initialBalanceMinor: 50000,
};

function movement(overrides: Record<string, unknown>) {
  return {
    id: 'mov-1',
    accountId: 'acc-1',
    type: 'expense',
    amountMinor: 350,
    currency: 'EUR',
    date: '2026-11-20',
    concept: 'Café',
    category: 'Ocio',
    createdAt: '2026-11-20T00:00:00.000Z',
    ...overrides,
  };
}

const movements = [
  movement({ id: 'mov-1', concept: 'Café', date: '2026-11-20' }),
  movement({
    id: 'mov-2',
    concept: 'Nómina',
    type: 'income',
    amountMinor: 200000,
    category: 'Ingresos',
    date: '2026-11-19',
  }),
  movement({
    id: 'mov-3',
    concept: 'Suscripción',
    amountMinor: 999,
    category: 'Suscripciones',
    accountId: 'acc-2',
    date: '2026-11-18',
  }),
];

function load() {
  state.accounts = [account, secondAccount];
  state.movements = movements;
  state.mobile = false;
  state.compactBalance = false;
  state.visibleDate = null;
  state.searchParams = '';
}

beforeEach(() => {
  load();
  for (const fn of [state.push, state.openMovement, state.openImport, state.downloadCsv]) {
    fn.mockReset();
  }
});

describe('MovementsScreen', () => {
  it('lista los movimientos y abre el detalle al pulsar uno', async () => {
    const user = userEvent.setup();
    render(<MovementsScreen />);

    expect(screen.getAllByText('Café').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Nómina').length).toBeGreaterThan(0);

    await user.click(screen.getAllByRole('button', { name: /Café/ })[0]!);
    expect(state.push).toHaveBeenCalledWith('/movimientos/mov-1');
  });

  it('filtra por concepto y permite limpiar los filtros', async () => {
    const user = userEvent.setup();
    render(<MovementsScreen />);

    await user.type(screen.getByRole('searchbox', { name: 'Buscar movimientos' }), 'café');

    await waitFor(() => expect(screen.queryAllByText('Nómina')).toHaveLength(0));
    expect(screen.getAllByText('Café').length).toBeGreaterThan(0);

    await user.type(screen.getByRole('searchbox', { name: 'Buscar movimientos' }), 'zzz');
    expect(await screen.findByText('Ningún movimiento coincide')).toBeInTheDocument();

    await user.click(screen.getAllByRole('button', { name: 'Limpiar filtros' })[0]!);
    expect((await screen.findAllByText('Nómina')).length).toBeGreaterThan(0);
  });

  it('muestra el estado vacío y permite añadir el primer movimiento', async () => {
    state.movements = [];
    const user = userEvent.setup();
    render(<MovementsScreen />);

    expect(screen.getByText('Todavía no hay movimientos')).toBeInTheDocument();

    await user.click(screen.getAllByRole('button', { name: 'Añadir movimiento' })[0]!);
    expect(state.openMovement).toHaveBeenCalled();
  });

  it('exporta los movimientos filtrados a CSV', async () => {
    const user = userEvent.setup();
    render(<MovementsScreen />);

    await user.click(screen.getAllByRole('button', { name: 'Exportar CSV' })[0]!);

    expect(state.downloadCsv).toHaveBeenCalledTimes(1);
    const [filename, contents] = state.downloadCsv.mock.calls[0] as [string, string];
    expect(filename).toMatch(/^akari-movimientos-\d{4}-\d{2}-\d{2}\.csv$/);
    expect(contents).toContain('Café');
    expect(contents).toContain('Nómina');
  });

  it('aplica la cuenta de la URL y pasa el filtro al importar', async () => {
    state.searchParams = 'cuenta=acc-1';
    const user = userEvent.setup();
    render(<MovementsScreen />);

    expect(screen.getByRole('combobox', { name: 'Cuenta' })).toHaveTextContent('Cuenta diaria');
    expect(screen.queryAllByText('Suscripción')).toHaveLength(0);

    await user.click(screen.getAllByRole('button', { name: 'Importar movimientos' })[0]!);
    expect(state.openImport).toHaveBeenCalledWith({ accountId: 'acc-1' });
  });

  it('en móvil abre el modal de filtros y lo cierra', async () => {
    state.mobile = true;
    const user = userEvent.setup();
    render(<MovementsScreen />);

    expect(screen.queryByRole('combobox', { name: 'Cuenta' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Filtros' }));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText('Filtros')).toBeInTheDocument();
    expect(within(dialog).getByRole('combobox', { name: 'Cuenta' })).toHaveTextContent(
      'Todas las cuentas',
    );

    await user.click(within(dialog).getByRole('button', { name: 'Ver movimientos' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('muestra la barra compacta con la fecha visible en móvil', () => {
    state.mobile = true;
    state.compactBalance = true;
    state.visibleDate = '2026-01-15';
    render(<MovementsScreen />);

    const compact = document.querySelector<HTMLElement>('[data-balance-compact]');
    expect(compact).not.toBeNull();
    expect(compact?.textContent).toMatch(/jueves, 15 de enero de 2026/i);
    expect(within(compact!).queryByRole('combobox', { name: 'Cuenta' })).not.toBeInTheDocument();
  });
});
