'use client';

import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { axe } from 'jest-axe';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { plannedMovementMoveId } from '@akari/domain';
import type {
  Account,
  InstallmentPlan,
  Movement,
  PlannedMovement,
  Recurrence,
} from '@akari/domain';

const navigation = vi.hoisted(() => ({
  search: '',
  replace: vi.fn(),
}));
const payments = vi.hoisted(() => ({
  payRecurrence: vi.fn(),
  registerInstallment: vi.fn(),
  settlePlannedMovement: vi.fn(),
  unsettlePlannedMovement: vi.fn(),
  createPlannedMovement: vi.fn(),
  updatePlannedMovement: vi.fn(),
  deletePlannedMovement: vi.fn(),
}));
const toast = vi.hoisted(() => vi.fn());

const state = {
  accounts: [] as Account[] | undefined,
  recurrences: [] as Recurrence[] | undefined,
  plans: [] as InstallmentPlan[] | undefined,
  plannedMovements: [] as PlannedMovement[] | undefined,
  movements: [] as Movement[] | undefined,
};

vi.mock('@web/hooks', () => ({
  useAccounts: () => state.accounts,
  useRecurrences: () => state.recurrences,
  useInstallments: () => state.plans,
  usePlannedMovements: () => state.plannedMovements,
  useMovements: () => state.movements,
  useCategoryColors: () => ({ Ocio: '#22c55e', Suscripciones: '#f97316' }),
  useSettings: () => ({ shellMode: 'sidebar' }),
}));
vi.mock('@web/components/providers', () => ({
  useData: () => ({ repositories: {} }),
}));
vi.mock('@web/lib/clock', () => ({
  appTodayKey: () => '2026-11-30',
  appNow: () => new Date('2026-11-30T12:00:00'),
}));
vi.mock('@akari/domain', async () => {
  const actual = await vi.importActual<typeof import('@akari/domain')>('@akari/domain');
  return { ...actual, ...payments };
});
vi.mock('@akari/ui', async () => {
  const actual = await vi.importActual<typeof import('@akari/ui')>('@akari/ui');
  return { ...actual, useToast: () => ({ toast }) };
});
vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: navigation.replace }),
  useSearchParams: () => new URLSearchParams(navigation.search),
}));
vi.mock('next/link', () => ({
  default: ({ href, children, ...props }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

import { PlannerScreen } from '@web/components/pages/planner';

const base = {
  currency: 'EUR',
  initialBalanceMinor: 1000,
  includeInTotal: true,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

const account: Account = {
  ...base,
  id: 'acc-1',
  name: 'Cuenta diaria',
  type: 'personal',
};

const cine: Recurrence = {
  id: 'rec-cine',
  accountId: 'acc-1',
  type: 'expense',
  amountMinor: 500,
  currency: 'EUR',
  concept: 'Cine',
  category: 'Ocio',
  frequency: 'weekly',
  nextDate: '2026-11-02',
  createdAt: '2026-10-01T00:00:00.000Z',
};

const video: Recurrence = {
  id: 'rec-video',
  accountId: 'acc-1',
  type: 'expense',
  amountMinor: 1299,
  currency: 'EUR',
  concept: 'Vídeo',
  category: 'Suscripciones',
  frequency: 'monthly',
  nextDate: '2026-12-05',
  createdAt: '2026-01-01T00:00:00.000Z',
};

const payroll: Recurrence = {
  id: 'rec-income',
  accountId: 'acc-1',
  type: 'income',
  amountMinor: 200000,
  currency: 'EUR',
  concept: 'Nómina',
  category: 'Ingresos',
  frequency: 'monthly',
  nextDate: '2026-11-30',
  createdAt: '2026-01-01T00:00:00.000Z',
};

const laptop: InstallmentPlan = {
  id: 'plan-portatil',
  accountId: 'acc-1',
  concept: 'Portátil',
  totalMinor: 3000,
  currency: 'EUR',
  installments: 3,
  paidInstallments: 0,
  firstDueDate: '2026-11-10',
  frequency: 'monthly',
  createdAt: '2026-01-01T00:00:00.000Z',
};

const paidVideo: Movement = {
  id: 'mov-video-early',
  accountId: 'acc-1',
  type: 'expense',
  amountMinor: 1299,
  currency: 'EUR',
  date: '2026-11-20',
  concept: 'Vídeo',
  category: 'Suscripciones',
  recurrenceId: 'rec-video',
  createdAt: '2026-11-20T10:00:00.000Z',
};

const plannedDinner: PlannedMovement = {
  id: 'pln-dinner',
  accountId: 'acc-1',
  type: 'expense',
  amountMinor: 4500,
  currency: 'EUR',
  date: '2026-11-27',
  concept: 'Cena de equipo',
  category: 'Ocio',
  note: 'Con Ana',
  createdAt: '2026-11-20T10:00:00.000Z',
};

const paidCineOctober: Movement = {
  id: 'mov-cine-oct',
  accountId: 'acc-1',
  type: 'expense',
  amountMinor: 500,
  currency: 'EUR',
  date: '2026-10-05',
  concept: 'Cine',
  category: 'Ocio',
  recurrenceId: 'rec-cine',
  createdAt: '2026-10-05T10:00:00.000Z',
};

function load(overrides: Partial<typeof state> = {}) {
  state.accounts = [account];
  state.recurrences = [cine, video, payroll];
  state.plans = [laptop];
  state.movements = [paidVideo, paidCineOctober];
  Object.assign(state, overrides);
}

beforeEach(() => {
  navigation.search = '';
  navigation.replace.mockReset();
  payments.payRecurrence.mockReset();
  payments.registerInstallment.mockReset();
  payments.settlePlannedMovement.mockReset();
  payments.unsettlePlannedMovement.mockReset();
  payments.createPlannedMovement.mockReset();
  payments.updatePlannedMovement.mockReset();
  payments.deletePlannedMovement.mockReset();
  toast.mockReset();
  load();
});

const heroText = () =>
  document.querySelector('[data-hero="planner"]')?.textContent?.replace(/\u00a0/g, ' ') ?? '';

describe('PlannerScreen', () => {
  it('muestra la previsión del mes actual y el enlace al mes siguiente', () => {
    render(<PlannerScreen />);

    expect(screen.getByRole('heading', { name: 'Noviembre de 2026' })).not.toBeNull();
    expect(heroText()).toContain('Te quedan');
    expect(heroText()).toContain('1.957,01 €');

    const nextMonth = screen.getByRole('link', { name: /Ver mes/ });
    expect(nextMonth.getAttribute('href')).toBe('/pagos/planificacion?mes=2026-12');
    expect(nextMonth.textContent).toContain('Diciembre');
    expect(nextMonth.textContent).toContain('1.957,01');
  });

  it('abre el desglose de la caja con saldo, cobros y pagos', async () => {
    const user = userEvent.setup();
    render(<PlannerScreen />);

    await user.click(screen.getByRole('button', { name: 'Desglose de la caja' }));
    expect(screen.getByText('Saldo hoy')).not.toBeNull();
    expect(screen.getByText('Cobros pendientes')).not.toBeNull();
    expect(screen.getByText('Pagos pendientes')).not.toBeNull();
    expect(screen.getAllByText('+2.000,00 €').length).toBeGreaterThan(0);
  });

  it('lista las ocurrencias, marca vencidas y solo ofrece acción a la más antigua', () => {
    render(<PlannerScreen />);

    const list = document.querySelector('[data-planner-list]');
    expect(list).not.toBeNull();
    expect(within(list as HTMLElement).getAllByText('Cine')).toHaveLength(5);
    expect(
      within(list as HTMLElement).getByRole('heading', { name: 'Hoy · 30 nov' }),
    ).not.toBeNull();
    expect(within(list as HTMLElement).getAllByRole('heading').length).toBeGreaterThan(1);
    expect(screen.getAllByText('Vencido').length).toBeGreaterThan(0);

    const actions = screen.getAllByRole('checkbox', { name: /^Marcar/ });
    expect(actions).toHaveLength(3);
    expect(
      screen.getByRole('checkbox', { name: 'Marcar pagado: Cine' }),
    ).not.toBeNull();
    expect(
      screen.getByRole('checkbox', { name: 'Marcar pagado: Portátil' }),
    ).not.toBeNull();
    expect(
      screen.getByRole('checkbox', { name: 'Marcar cobrado: Nómina' }),
    ).not.toBeNull();
    expect(
      screen.getByRole('checkbox', { name: 'Pagado: Vídeo' }),
    ).toBeChecked();

    expect(
      screen
        .getByRole('link', { name: /Ver movimiento de Vídeo/ })
        .getAttribute('href'),
    ).toBe('/movimientos/mov-video-early');
    expect(
      screen
        .getByRole('link', { name: /Ver detalle de Portátil/ })
        .getAttribute('href'),
    ).toBe('/cuotas/plan-portatil');
  });

  it('navega entre meses y conserva el mes en la URL', async () => {
    const user = userEvent.setup();
    const first = render(<PlannerScreen />);

    await user.click(screen.getAllByRole('button', { name: 'Mes siguiente' })[0]!);
    expect(navigation.replace).toHaveBeenCalledWith('/pagos/planificacion?mes=2026-12');
    first.unmount();

    navigation.search = 'mes=2026-12';
    render(<PlannerScreen />);
    expect(screen.getByRole('heading', { name: 'Diciembre de 2026' })).not.toBeNull();
    await user.click(screen.getByRole('button', { name: 'Hoy' }));
    expect(navigation.replace).toHaveBeenCalledWith('/pagos/planificacion');
  });

  it('carga un deep link a un mes pasado y muestra lo registrado', () => {
    navigation.search = 'mes=2026-10';
    render(<PlannerScreen />);

    expect(screen.getByRole('heading', { name: 'Octubre de 2026' })).not.toBeNull();
    expect(heroText()).toContain('Resultado ·');
    expect(screen.getByRole('checkbox', { name: 'Pagado: Cine' })).toBeChecked();
    expect(
      screen
        .getByRole('link', { name: /Ver movimiento de Cine/ })
        .getAttribute('href'),
    ).toBe('/movimientos/mov-cine-oct');
    expect(screen.queryByRole('checkbox', { name: /^Marcar/ })).toBeNull();
  });

  it('cae al mes actual con un parámetro inválido o fuera del rango', () => {
    navigation.search = 'mes=2026-13';
    const first = render(<PlannerScreen />);
    expect(screen.getByRole('heading', { name: 'Noviembre de 2026' })).not.toBeNull();
    first.unmount();

    navigation.search = 'mes=2030-01';
    render(<PlannerScreen />);
    expect(screen.getByRole('heading', { name: 'Noviembre de 2026' })).not.toBeNull();
  });

  it('marca pagos de recurrencias y cuotas y confirma el resultado', async () => {
    const user = userEvent.setup();
    render(<PlannerScreen />);

    await user.click(screen.getByRole('checkbox', { name: 'Marcar pagado: Cine' }));
    await waitFor(() => {
      expect(payments.payRecurrence).toHaveBeenCalledWith({}, 'rec-cine', {
        date: '2026-11-30',
        currentMemberName: 'Marta',
      });
    });
    expect(toast).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'Pago registrado', tone: 'success' }),
    );

    await user.click(
      screen.getByRole('checkbox', { name: 'Marcar pagado: Portátil' }),
    );
    await waitFor(() => {
      expect(payments.registerInstallment).toHaveBeenCalledWith({}, 'plan-portatil');
    });

    await user.click(screen.getByRole('checkbox', { name: 'Marcar cobrado: Nómina' }));
    await waitFor(() => {
      expect(payments.payRecurrence).toHaveBeenCalledWith({}, 'rec-income', {
        date: '2026-11-30',
        currentMemberName: 'Marta',
      });
    });
  });

  it('muestra el estado vacío con acción para crear un pago', () => {
    load({ recurrences: [], plans: [], movements: [] });
    render(<PlannerScreen />);

    expect(screen.getByText('Todavía no hay movimientos previstos')).not.toBeNull();
    expect(screen.getAllByRole('button', { name: 'Añadir partida' }).length).toBeGreaterThan(0);
    expect(
      screen.getByRole('link', { name: 'Ir a Pagos' }).getAttribute('href'),
    ).toBe('/pagos');
  });

  it('muestra un mes pasado sin registros sin inventar ocurrencias', () => {
    navigation.search = 'mes=2026-10';
    load({ plans: [], movements: [] });
    render(<PlannerScreen />);

    expect(screen.getByText('Sin movimientos en octubre de 2026')).not.toBeNull();
  });

  it('separa los totales de varias divisas', () => {
    const usdAccount: Account = {
      ...base,
      id: 'acc-usd',
      name: 'Cuenta USD',
      currency: 'USD',
      type: 'personal',
    };
    const phone: InstallmentPlan = {
      ...laptop,
      id: 'plan-movil',
      accountId: 'acc-usd',
      concept: 'Móvil',
      currency: 'USD',
      totalMinor: 2000,
      installments: 2,
    };
    load({ accounts: [account, usdAccount], plans: [laptop, phone] });
    render(<PlannerScreen />);

    const currencies = [...document.querySelectorAll('[data-planner-currency]')].map(
      (element) => element.getAttribute('data-planner-currency'),
    );
    expect(currencies).toEqual(expect.arrayContaining(['EUR', 'USD']));
  });

  it('no tiene violaciones de accesibilidad', async () => {
    const { container } = render(<PlannerScreen />);
    expect(await axe(container)).toHaveNoViolations();
  });

  it('añade una partida desde el diálogo', async () => {
    const user = userEvent.setup();
    render(<PlannerScreen />);

    await user.click(screen.getAllByRole('button', { name: 'Añadir partida' })[0]!);
    const dialog = screen.getByRole('dialog', { name: 'Nueva partida' });
    await user.type(within(dialog).getByLabelText(/Importe/), '45,00');
    await user.type(within(dialog).getByLabelText(/Concepto/), 'Cena de equipo');
    await user.click(within(dialog).getByRole('button', { name: 'Añadir partida' }));

    await waitFor(() => {
      expect(payments.createPlannedMovement).toHaveBeenCalledWith(
        {},
        expect.objectContaining({
          accountId: 'acc-1',
          type: 'expense',
          amountMinor: 4500,
          date: '2026-11-30',
          concept: 'Cena de equipo',
          category: 'Ocio',
        }),
      );
    });
  });

  it('marca y desmarca una partida y abre su edición', async () => {
    const user = userEvent.setup();
    load({ plannedMovements: [plannedDinner] });
    const first = render(<PlannerScreen />);

    await user.click(screen.getByRole('button', { name: 'Editar partida: Cena de equipo' }));
    expect(screen.getByRole('dialog', { name: 'Editar partida' })).not.toBeNull();
    await user.click(screen.getByRole('button', { name: 'Cancelar' }));

    await user.click(screen.getByRole('checkbox', { name: 'Marcar pagado: Cena de equipo' }));
    await waitFor(() => {
      expect(payments.settlePlannedMovement).toHaveBeenCalledWith({}, 'pln-dinner', {
        date: '2026-11-30',
        currentMemberName: 'Marta',
      });
    });
    first.unmount();

    load({
      plannedMovements: [plannedDinner],
      movements: [
        {
          id: plannedMovementMoveId('pln-dinner'),
          accountId: 'acc-1',
          type: 'expense',
          amountMinor: 4500,
          currency: 'EUR',
          date: '2026-11-30',
          concept: 'Cena de equipo',
          category: 'Ocio',
          createdAt: '2026-11-30T10:00:00.000Z',
        },
      ],
    });
    render(<PlannerScreen />);
    expect(screen.getByRole('checkbox', { name: 'Desmarcar partida: Cena de equipo' })).toBeChecked();

    await user.click(screen.getByRole('checkbox', { name: 'Desmarcar partida: Cena de equipo' }));
    await waitFor(() => {
      expect(payments.unsettlePlannedMovement).toHaveBeenCalledWith({}, 'pln-dinner');
    });
  });

  it('muestra «Te falta» cuando el saldo no cubre los pagos pendientes', () => {
    load({
      accounts: [{ ...account, initialBalanceMinor: 1000 }],
      recurrences: [],
      plans: [],
      movements: [],
      plannedMovements: [plannedDinner],
    });
    render(<PlannerScreen />);

    expect(heroText()).toContain('Te falta');
    expect(heroText()).toContain('35,00 €');
  });

  it('elimina una partida pendiente con confirmación', async () => {
    const user = userEvent.setup();
    load({ plannedMovements: [plannedDinner] });
    render(<PlannerScreen />);

    await user.click(screen.getByRole('button', { name: 'Editar partida: Cena de equipo' }));
    const dialog = screen.getByRole('dialog', { name: 'Editar partida' });
    await user.click(within(dialog).getByRole('button', { name: 'Eliminar partida' }));
    await user.click(
      within(dialog).getByRole('button', { name: 'Confirmar eliminación de la partida' }),
    );

    await waitFor(() => {
      expect(payments.deletePlannedMovement).toHaveBeenCalledWith({}, 'pln-dinner');
    });
  });

  it('propone la fecha del mes seleccionado al añadir una partida', async () => {
    const user = userEvent.setup();
    navigation.search = 'mes=2026-12';
    render(<PlannerScreen />);

    await user.click(screen.getAllByRole('button', { name: 'Añadir partida' })[0]!);
    const dialog = screen.getByRole('dialog', { name: 'Nueva partida' });
    expect(within(dialog).getByRole('button', { name: /Fecha prevista/ })).toHaveTextContent(
      '1 de diciembre de 2026',
    );
  });

  it('muestra los ingresos ya cobrados del mes, como la nómina', async () => {
    const user = userEvent.setup();
    load({
      movements: [
        paidVideo,
        paidCineOctober,
        {
          id: 'mov-salary',
          accountId: 'acc-1',
          type: 'income',
          amountMinor: 240000,
          currency: 'EUR',
          date: '2026-11-01',
          concept: 'Nómina',
          category: 'Ingresos',
          createdAt: '2026-11-01T08:00:00.000Z',
        },
      ],
    });
    render(<PlannerScreen />);

    await user.click(screen.getByRole('button', { name: 'Desglose de la caja' }));
    expect(screen.getByText('Ya cobrado')).not.toBeNull();
    expect(screen.getAllByText('2.400,00 €').length).toBeGreaterThan(0);
  });
});
