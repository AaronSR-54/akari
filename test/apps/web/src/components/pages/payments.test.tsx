'use client';

import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi, afterEach, beforeEach } from 'vitest';
import type { Account, InstallmentPlan, Recurrence } from '@akari/domain';

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-11-29T12:00:00'));
  ObserverStub.instances = [];
});

class ObserverStub {
  static instances: ObserverStub[] = [];
  readonly callback: IntersectionObserverCallback;

  constructor(callback: IntersectionObserverCallback) {
    this.callback = callback;
    ObserverStub.instances.push(this);
  }
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return [];
  }
}

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const state = {
  accounts: [] as Account[] | undefined,
  recurrences: [] as Recurrence[] | undefined,
  plans: [] as InstallmentPlan[] | undefined,
};

vi.mock('@web/hooks/data/accounts', () => ({
  useAccounts: () => state.accounts,
}));
vi.mock('@web/hooks/data/recurrences', () => ({
  useRecurrences: () => state.recurrences,
}));
vi.mock('@web/hooks/data/installments', () => ({
  useInstallments: () => state.plans,
}));
vi.mock('@web/hooks/data/movements', () => ({
  useMovements: () => [],
  useRecurrenceMovements: () => [],
}));
vi.mock('@web/hooks/data/categories', () => ({
  useCategoryColors: () => ({ Suscripciones: '#f97316' }),
}));
vi.mock('@web/hooks/data/settings', () => ({
  useSettings: () => undefined,
}));
vi.mock('@web/components/providers', () => ({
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
const navigation = vi.hoisted(() => ({ push: vi.fn(), prefetch: vi.fn() }));
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: navigation.push, prefetch: navigation.prefetch }),
}));

import { PaymentsScreen } from '@web/components/pages/payments';
import { PagosTabs } from '@web/components/pagos-tabs';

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
  bankId: 'bbva',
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

    expect(screen.getAllByText('Vídeo').length).toBeGreaterThan(1);
    expect(screen.getByText('Gimnasio')).not.toBeNull();
    expect(screen.getAllByText('Portátil').length).toBeGreaterThan(1);
    expect(screen.getAllByText('Suscripciones').length).toBeGreaterThan(0);
    expect(screen.getByText('Pausada')).not.toBeNull();
    expect(screen.getByText('Diciembre de 2026')).not.toBeNull();
    expect(screen.getByText('Febrero de 2027')).not.toBeNull();
    expect(
      screen
        .getAllByRole('link', { name: /Ver detalle de Vídeo/ })[0]
        ?.getAttribute('href'),
    ).toBe('/recurrentes/rec-1');
    expect(
      screen
        .getAllByRole('link', { name: /Ver detalle de Portátil/ })[0]
        ?.getAttribute('href'),
    ).toBe('/cuotas/plan-1');
    const fila = screen.getAllByRole('link', { name: /Ver detalle de Vídeo/ })[0];
    expect(fila?.querySelector('[data-bank="bbva"]')).not.toBeNull();
    expect(screen.getAllByText('Cuenta diaria').length).toBeGreaterThan(0);
    expect(screen.queryByRole('button', { name: /Pausar|Editar|Finalizar|Eliminar/ })).toBeNull();
  });

  it('repite cada cuota en su mes y suma el total del mes en la cabecera', () => {
    load();
    render(<PaymentsScreen />);

    const monthTotal = (key: string) =>
      document.querySelector(`[data-month-total="${key}"]`)?.textContent?.replace(/\u00a0/g, ' ');

    const december = screen.getByRole('region', { name: 'Diciembre de 2026' });
    expect(within(december).getByText(/1 pago/)).not.toBeNull();
    expect(monthTotal('2026-12')).toBe('12,99 €');

    const february = screen.getByRole('region', { name: 'Febrero de 2027' });
    expect(within(february).getByText('4 de 12')).not.toBeNull();
    expect(monthTotal('2027-02')).toBe('112,99 €');

    const march = screen.getByRole('region', { name: 'Marzo de 2027' });
    expect(within(march).getByText('5 de 12')).not.toBeNull();
    expect(monthTotal('2027-03')).toBe('112,99 €');

    expect(
      screen.getAllByRole('link', { name: /Ver detalle de Portátil/ }),
    ).toHaveLength(9);
  });

  it('monta los meses lejanos solo cuando se acercan al viewport', () => {
    load();
    vi.stubGlobal('IntersectionObserver', ObserverStub);
    render(<PaymentsScreen />);

    const february = screen.getByRole('region', { name: 'Febrero de 2027' });
    expect(within(february).queryAllByRole('link')).toHaveLength(0);
    expect(february.querySelector('[aria-hidden="true"]')).not.toBeNull();

    act(() =>
      ObserverStub.instances.forEach((observer) =>
        observer.callback(
          [{ isIntersecting: true } as IntersectionObserverEntry],
          observer as unknown as IntersectionObserver,
        ),
      ),
    );

    expect(within(february).getByText('4 de 12')).not.toBeNull();
  });

  it('filtra por recurrentes y por pagos a plazos', async () => {
    const user = userEvent.setup();
    load();
    render(<PaymentsScreen />);

    await user.click(screen.getByRole('tab', { name: 'Recurrentes' }));
    expect(screen.getAllByText('Vídeo').length).toBeGreaterThan(0);
    expect(screen.queryByText('Portátil')).toBeNull();

    await user.click(screen.getByRole('tab', { name: 'A plazos' }));
    expect(screen.getAllByText('Portátil').length).toBeGreaterThan(0);
    expect(screen.queryByText('Vídeo')).toBeNull();
  });

  it('muestra el calendario con los pagos marcados por estado', () => {
    load();
    render(<PaymentsScreen />);

    const panel = document.querySelector('[data-payments-calendar]');
    expect(panel).not.toBeNull();
    expect(panel?.className).toContain('bg-surface-sunken');
    expect(panel?.className).not.toContain('border-border-subtle');
    expect(screen.queryByRole('heading', { name: 'Calendario' })).toBeNull();
    expect(document.querySelector('[data-filters-panel]')?.contains(panel)).toBe(true);
    const day = within(panel as HTMLElement).getByRole('button', {
      name: /15 nov 2026, 100,00/,
    });
    expect(day.className).toContain('bg-status-positive-soft');
  });

  it('mantiene el selector de cuenta en el hero y agrupa acciones y calendario en el panel', () => {
    load();
    render(<PaymentsScreen />);

    const hero = document.querySelector('[data-hero="payments"]');
    expect(hero).not.toBeNull();
    expect(within(hero as HTMLElement).getByRole('combobox', { name: 'Cuenta' })).not.toBeNull();
    const panel = document.querySelector('[data-filters-panel]');
    expect(panel).not.toBeNull();
    const scope = within(panel as HTMLElement);
    expect(scope.queryByRole('combobox', { name: 'Cuenta' })).toBeNull();
    expect(scope.getByRole('tab', { name: 'Recurrentes' })).not.toBeNull();
    expect(scope.getByText('Añadir recurrente')).not.toBeNull();
    expect(scope.getByText('Añadir a plazos')).not.toBeNull();
    expect(scope.queryByTestId('calendar-body')).not.toBeNull();
    const hollow = scope.queryByTestId('calendar-body')?.closest('[data-payments-calendar]');
    expect(hollow?.className).toContain('bg-surface-sunken');
  });

  it('resume el compromiso mensual sin contar pausadas', () => {
    load();
    render(<PaymentsScreen />);

    expect(screen.getByText('Compromiso mensual')).not.toBeNull();
    const hero = document.querySelector('[data-hero="payments"]');
    expect(hero?.textContent?.replace(/\u00a0/g, ' ')).toContain('112,99 €');
    const subtitle = screen.getByText('Compromiso mensual').closest('p');
    expect(subtitle?.previousElementSibling?.textContent?.replace(/\u00a0/g, ' ')).toContain(
      '112,99 €',
    );
    expect(screen.queryByText(/recurrentes activas/)).toBeNull();
    expect(screen.queryByText(/Ingresos recurrentes/)).toBeNull();
  });

  it('muestra cero en el compromiso mensual cuando no hay pagos', () => {
    load({ recurrences: [], plans: [] });

    render(<PaymentsScreen />);

    const hero = document.querySelector('[data-hero="payments"]');
    expect(hero?.textContent?.replace(/\u00a0/g, ' ')).toContain('0,00 €');
    expect(hero?.textContent).not.toContain('—');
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
    const hero = document.querySelector('[data-hero="payments"]');
    expect(hero?.textContent?.replace(/\u00a0/g, ' ')).toContain('0,00 €');
    expect(hero?.textContent).not.toContain('—');
  });

  it('muestra estados vacíos con su acción', () => {
    load({ recurrences: [], plans: [] });
    render(<PaymentsScreen />);

    expect(screen.getByText('Todavía no hay pagos programados')).not.toBeNull();
    expect(screen.getByRole('button', { name: 'Añadir un pago' })).not.toBeNull();
  });

  it('ofrece la pestaña de planificación desde el selector', async () => {
    load();
    const user = userEvent.setup();
    render(<PagosTabs active="programados" />);

    const tab = screen.getByRole('tab', { name: 'Planificación' });
    await user.click(tab);
    expect(navigation.push).toHaveBeenCalledWith('/pagos/planificacion');
  });
});
