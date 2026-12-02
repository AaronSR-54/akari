'use client';

import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { Account, Movement, Recurrence } from '@akari/domain';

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

const state: {
  detail: {
    recurrence: Recurrence;
    account: Account;
    movements: Movement[];
  } | null;
} = {
  detail: {
    recurrence,
    account,
    movements: [
      {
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
      },
    ],
  },
};

vi.mock('@web/components/hooks', () => ({
  useRecurrenceDetail: () => state.detail,
  useCategoryColors: () => ({ Suscripciones: '#f97316' }),
  useSettings: () => undefined,
  useMovement: () => null,
  useAccount: () => null,
  useAccounts: () => [],
  useGroupExpense: () => null,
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

  it('no ofrece registrar el pago de una recurrencia pausada', () => {
    const original = state.detail;
    state.detail = {
      ...original!,
      recurrence: { ...recurrence, paused: true },
    };
    render(<RecurrenceDetailScreen recurrenceId="rec-1" />);

    expect(screen.queryByRole('button', { name: 'Registrar pago' })).toBeNull();
    state.detail = original;
  });

  it('pausa la recurrencia desde el detalle', async () => {
    const user = userEvent.setup();
    render(<RecurrenceDetailScreen recurrenceId="rec-1" />);

    await user.click(screen.getByRole('button', { name: 'Pausar' }));

    expect(put).toHaveBeenCalledWith(expect.objectContaining({ id: 'rec-1', paused: true }));
  });

  it('abre la edición en modal', async () => {
    const user = userEvent.setup();
    render(<RecurrenceDetailScreen recurrenceId="rec-1" />);

    await user.click(screen.getByRole('button', { name: 'Editar' }));

    expect(screen.getByRole('dialog', { name: 'Editar recurrencia' })).not.toBeNull();
  });

  it('cambia la fecha base desde el calendario', async () => {
    const user = userEvent.setup();
    render(<RecurrenceDetailScreen recurrenceId="rec-1" />);

    await user.click(screen.getByRole('button', { name: 'Cambiar fecha' }));
    const dialog = screen.getByRole('dialog', { name: 'Cambiar fecha base' });
    await user.click(within(dialog).getByRole('button', { name: 'Guardar fecha' }));

    expect(put).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'rec-1', nextDate: recurrence.nextDate }),
    );
  });

  it('finaliza la recurrencia y vuelve a pagos', async () => {
    const user = userEvent.setup();
    render(<RecurrenceDetailScreen recurrenceId="rec-1" />);

    await user.click(screen.getByRole('button', { name: 'Finalizar' }));
    const dialog = screen.getByRole('dialog', { name: 'Finalizar recurrencia' });
    await user.click(within(dialog).getByRole('button', { name: 'Finalizar' }));

    expect(remove).toHaveBeenCalledWith('rec-1');
    expect(push).toHaveBeenCalledWith('/pagos');
  });
});
