'use client';

import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type {
  Account,
  CategoryBudgetStatus,
  InstallmentPlan,
  Movement,
  Recurrence,
} from '@akari/domain';

const push = vi.fn();
const put = vi.fn().mockResolvedValue(undefined);
const remove = vi.fn().mockResolvedValue(undefined);
const movementPut = vi.fn().mockResolvedValue(undefined);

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

const payment: Movement = {
  id: 'mov-1',
  accountId: 'acc-1',
  type: 'expense',
  amountMinor: 1299,
  currency: 'EUR',
  date: '2026-11-01',
  concept: 'Vídeo',
  category: 'Suscripciones',
  recurrenceId: 'rec-1',
  createdAt: '2026-11-01T00:00:00.000Z',
};

const state: {
  detail: {
    recurrence: Recurrence;
    account: Account;
    movements: Movement[];
  } | null;
  recurrences: Recurrence[];
  plans: InstallmentPlan[];
  movements: Movement[];
  budgets: { statuses: CategoryBudgetStatus[] } | undefined;
} = {
  detail: {
    recurrence,
    account,
    movements: [payment],
  },
  recurrences: [],
  plans: [],
  movements: [payment],
  budgets: { statuses: [] },
};

vi.mock('@web/hooks', () => ({
  useRecurrenceDetail: () => state.detail,
  useCategoryColors: () => ({ Suscripciones: '#f97316' }),
  useSettings: () => undefined,
  useMovement: () => null,
  useAccount: () => null,
  useAccounts: () => [],
  useGroupExpense: () => null,
  useRecurrences: () => state.recurrences,
  useInstallments: () => state.plans,
  useMovements: () => state.movements,
  useCategoryBudgets: () => state.budgets,
  useCategories: () => [],
}));
vi.mock('@web/components/providers', () => ({
  useData: () => ({
    repositories: {
      recurrences: {
        get: async () => state.detail?.recurrence,
        put,
        delete: remove,
      },
      accounts: { get: async () => state.detail?.account },
      movements: { put: movementPut, listByAccount: async () => state.detail?.movements ?? [] },
    },
  }),
}));
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push, back: vi.fn() }),
  usePathname: () => '/recurrentes/rec-1',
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

import { RecurrenceDetailScreen } from '@web/components/pages/recurrence-detail';
import { appTodayKey } from '@web/lib/clock';

beforeEach(() => {
  state.detail = { recurrence, account, movements: [payment] };
  state.recurrences = [];
  state.plans = [];
  state.movements = [payment];
  state.budgets = { statuses: [] };
});

describe('RecurrenceDetailScreen', () => {
  it('muestra los datos y enlaza con la cuenta y el panel', () => {
    render(<RecurrenceDetailScreen recurrenceId="rec-1" />);

    expect(screen.getAllByText('Vídeo').length).toBeGreaterThan(0);
    expect(screen.getAllByText('12,99 €').length).toBeGreaterThan(0);
    expect(screen.getByText('Calendario de pagos')).not.toBeNull();
    expect(screen.getAllByText('Próximo pago').length).toBeGreaterThan(0);
    expect(
      screen.getByRole('link', { name: 'Cuenta diaria' }).getAttribute('href'),
    ).toBe('/cuentas/acc-1');
    expect(screen.getByRole('heading', { name: 'Vídeo' })).not.toBeNull();
    expect(screen.getByText('Activa')).not.toBeNull();
    expect(screen.getByText('En cifras')).not.toBeNull();
    expect(screen.getByText('Coste anual')).not.toBeNull();
    expect(screen.getByText(/155,88/)).not.toBeNull();
    expect(screen.getByText('Pagos registrados')).not.toBeNull();
    expect(screen.getByText('Pagado este año')).not.toBeNull();
    expect(screen.queryByText('Ese día')).toBeNull();
  });

  it('muestra los próximos pagos en la lista del calendario', async () => {
    const user = userEvent.setup();
    render(<RecurrenceDetailScreen recurrenceId="rec-1" />);

    expect(screen.queryByText('Próximos pagos')).toBeNull();

    await user.click(screen.getByRole('tab', { name: 'Lista' }));

    expect(screen.getByText(/Pagos 1–5 de \d+/)).not.toBeNull();
    expect(screen.getByText(/1 de enero de 2027/)).not.toBeNull();
  });

  it('registra el siguiente pago desde el detalle', async () => {
    const user = userEvent.setup();
    movementPut.mockClear();
    put.mockClear();
    render(<RecurrenceDetailScreen recurrenceId="rec-1" />);

    await user.click(screen.getByRole('button', { name: 'Registrar pago' }));

    const dialog = screen.getByRole('dialog', { name: 'Registrar pago' });
    expect(dialog).toHaveTextContent(/12,99 €/);
    expect(dialog).toHaveTextContent(/1 de diciembre de 2026/);
    expect(movementPut).not.toHaveBeenCalled();

    await user.click(within(dialog).getByRole('button', { name: 'Registrar pago' }));

    await waitFor(() => expect(movementPut).toHaveBeenCalledTimes(1));
    expect(movementPut).toHaveBeenCalledWith(
      expect.objectContaining({
        accountId: 'acc-1',
        recurrenceId: 'rec-1',
        type: 'expense',
        date: appTodayKey(),
      }),
    );
    expect(put).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'rec-1', nextDate: '2027-01-01' }),
    );
  });

  it('permite imputar el pago a la fecha prevista', async () => {
    const user = userEvent.setup();
    movementPut.mockClear();
    put.mockClear();
    render(<RecurrenceDetailScreen recurrenceId="rec-1" />);

    await user.click(screen.getByRole('button', { name: 'Registrar pago' }));
    const dialog = screen.getByRole('dialog', { name: 'Registrar pago' });
    await user.click(within(dialog).getByRole('tab', { name: /Fecha prevista/ }));
    await user.click(within(dialog).getByRole('button', { name: 'Registrar pago' }));

    await waitFor(() => expect(movementPut).toHaveBeenCalledTimes(1));
    expect(movementPut).toHaveBeenCalledWith(
      expect.objectContaining({ recurrenceId: 'rec-1', date: '2026-12-01' }),
    );
  });

  it('no ofrece registrar el pago de una recurrencia pausada', async () => {
    const user = userEvent.setup();
    const original = state.detail;
    state.detail = {
      ...original!,
      recurrence: { ...recurrence, paused: true },
    };
    render(<RecurrenceDetailScreen recurrenceId="rec-1" />);

    expect(screen.queryByRole('button', { name: 'Registrar pago' })).toBeNull();
    expect(screen.getByText('En pausa')).not.toBeNull();
    expect(screen.queryByRole('button', { name: 'Reanudar' })).toBeNull();

    await user.click(screen.getByRole('button', { name: 'Editar' }));
    const dialog = screen.getByRole('dialog', { name: 'Editar recurrencia' });
    expect(within(dialog).getByRole('button', { name: 'Reanudar' })).not.toBeNull();
    state.detail = original;
  });

  it('pausa la recurrencia desde la edición', async () => {
    const user = userEvent.setup();
    render(<RecurrenceDetailScreen recurrenceId="rec-1" />);

    await user.click(screen.getByRole('button', { name: 'Editar' }));
    const dialog = screen.getByRole('dialog', { name: 'Editar recurrencia' });
    await user.click(within(dialog).getByRole('button', { name: 'Pausar' }));

    expect(put).toHaveBeenCalledWith(expect.objectContaining({ id: 'rec-1', paused: true }));
  });

  it('abre la edición en modal', async () => {
    const user = userEvent.setup();
    render(<RecurrenceDetailScreen recurrenceId="rec-1" />);

    await user.click(screen.getByRole('button', { name: 'Editar' }));

    expect(screen.getByRole('dialog', { name: 'Editar recurrencia' })).not.toBeNull();
  });

  it('muestra el historial y lo expande con Ver todos', async () => {
    const user = userEvent.setup();
    const payments = Array.from({ length: 6 }, (_, index) => ({
      ...payment,
      id: `payment-${index}`,
      date: `2026-09-0${6 - index}`,
      createdAt: `2026-09-0${6 - index}T00:00:00.000Z`,
    }));
    state.detail = { ...state.detail!, movements: payments };
    state.movements = payments;
    render(<RecurrenceDetailScreen recurrenceId="rec-1" />);

    await user.click(screen.getByRole('tab', { name: 'Historial' }));

    expect(screen.getByText(/6 pagos/)).not.toBeNull();
    expect(screen.queryByText('1 de septiembre de 2026')).toBeNull();

    await user.click(screen.getByRole('button', { name: 'Ver todos' }));

    expect(screen.getByText('1 de septiembre de 2026')).not.toBeNull();
    expect(screen.getByRole('button', { name: 'Ver menos' })).not.toBeNull();
  });

  it('muestra otros pagos del día y su total', async () => {
    const user = userEvent.setup();
    state.recurrences = [
      {
        ...recurrence,
        id: 'rec-2',
        concept: 'Gimnasio',
        amountMinor: 3990,
        nextDate: '2026-12-01',
      },
    ];
    state.plans = [
      {
        id: 'plan-1',
        accountId: 'acc-1',
        concept: 'Seguro',
        totalMinor: 20000,
        currency: 'EUR',
        installments: 2,
        paidInstallments: 0,
        firstDueDate: '2026-12-01',
        frequency: 'monthly',
        createdAt: '2026-11-01T00:00:00.000Z',
      },
    ];
    render(<RecurrenceDetailScreen recurrenceId="rec-1" />);

    await user.click(screen.getByRole('tab', { name: 'Ese día' }));

    expect(screen.getByText('Gimnasio')).not.toBeNull();
    expect(screen.getByText(/139,90/)).not.toBeNull();
    expect(screen.getByRole('link', { name: 'Gimnasio' }).getAttribute('href')).toBe(
      '/recurrentes/rec-2',
    );
    expect(screen.getByRole('link', { name: /Seguro · Cuota 1/ }).getAttribute('href')).toBe(
      '/cuotas/plan-1',
    );
  });

  it('muestra el gasto y el presupuesto de la categoría en el resumen', () => {
    const month = appTodayKey().slice(0, 7);
    state.movements = [
      { ...payment, id: 'current', date: `${month}-02`, amountMinor: 1299 },
      { ...payment, id: 'other', date: `${month}-03`, amountMinor: 3701, category: 'Ocio' },
    ];
    state.budgets = {
      statuses: [
        {
          budget: {
            id: 'budget-1',
            category: 'Suscripciones',
            amountMinor: 5000,
            currency: 'EUR',
            period: 'monthly',
            createdAt: '2026-01-01T00:00:00.000Z',
            updatedAt: '2026-01-01T00:00:00.000Z',
          },
          limitMinor: 5000,
          spentMinor: 1299,
          remainingMinor: 3701,
          percent: 26,
          state: 'ok',
        },
      ],
    };
    render(<RecurrenceDetailScreen recurrenceId="rec-1" />);

    expect(screen.getByText('Gasto de Suscripciones en el mes')).not.toBeNull();
    expect(screen.getAllByText('26 %').length).toBeGreaterThan(0);
    expect(screen.getByText('Presupuesto')).not.toBeNull();
    expect(screen.getByText(/37,01/)).not.toBeNull();
    expect(document.querySelector('[data-budget-meter]')).not.toBeNull();
  });

  it('una recurrencia de ingreso no muestra filas de presupuesto', () => {
    state.detail = {
      ...state.detail!,
      recurrence: {
        ...recurrence,
        type: 'income',
        concept: 'Nómina',
        category: 'Ingresos',
      },
    };
    render(<RecurrenceDetailScreen recurrenceId="rec-1" />);

    expect(screen.queryByText(/^Presupuesto de/)).toBeNull();
    expect(screen.getByRole('button', { name: 'Registrar cobro' })).not.toBeNull();
  });

  it('finaliza la recurrencia desde Editar y vuelve a pagos', async () => {
    const user = userEvent.setup();
    render(<RecurrenceDetailScreen recurrenceId="rec-1" />);

    await user.click(screen.getByRole('button', { name: 'Editar' }));
    const editDialog = screen.getByRole('dialog', { name: 'Editar recurrencia' });
    await user.click(within(editDialog).getByRole('button', { name: 'Finalizar recurrencia' }));

    const confirm = screen.getByRole('dialog', { name: 'Finalizar recurrencia' });
    await user.click(within(confirm).getByRole('button', { name: 'Finalizar' }));

    expect(remove).toHaveBeenCalledWith('rec-1');
    expect(push).toHaveBeenCalledWith('/pagos');
  });
});
