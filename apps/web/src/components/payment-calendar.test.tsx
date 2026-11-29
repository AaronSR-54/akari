'use client';

import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { PaymentCalendarEntry } from './payment-calendar';

vi.mock('@akari/ui', async () => {
  const actual = await vi.importActual<typeof import('@akari/ui')>('@akari/ui');
  return { ...actual, useToast: () => ({ toast: vi.fn() }) };
});

import { PaymentCalendar } from './payment-calendar';

function entry(index: number): PaymentCalendarEntry {
  const day = String(index).padStart(2, '0');
  return {
    id: `entry-${index}`,
    date: `2026-12-${day}`,
    label: `Pago ${index}`,
    amountMinor: 1000 + index * 100,
    currency: 'EUR',
    status: 'pending',
  };
}

const entries = Array.from({ length: 10 }, (_, index) => entry(index + 1));

function renderCalendar(overrides: Partial<Parameters<typeof PaymentCalendar>[0]> = {}) {
  const onChangeBaseDate = vi.fn();
  render(
    <PaymentCalendar
      entries={entries}
      onChangeBaseDate={onChangeBaseDate}
      emptyMessage="Sin pagos."
      {...overrides}
    />,
  );
  return { onChangeBaseDate };
}

describe('PaymentCalendar', () => {
  it('abre en el calendario y resume el día con el próximo pago', () => {
    renderCalendar();

    expect(screen.getByRole('heading', { name: 'Calendario de pagos' })).not.toBeNull();
    expect(screen.getByRole('grid', { name: 'Diciembre 2026' })).not.toBeNull();
    expect(screen.getAllByText('1 dic 2026').length).toBeGreaterThan(0);
    const summary = document.querySelector('[data-day-summary]') as HTMLElement;
    expect(within(summary).getByText('Pago 1')).not.toBeNull();
    expect(within(summary).getByText('11,00 €')).not.toBeNull();
    expect(within(summary).getByText('1 pago')).not.toBeNull();
  });

  it('marca el fondo de los pagos hechos en verde y lista el día elegido', async () => {
    const user = userEvent.setup();
    renderCalendar({
      entries: [
        { ...entry(1), status: 'paid' },
        ...entries.slice(1),
      ],
    });

    const day = screen.getByRole('button', { name: /01 dic 2026, 11,00/ });
    expect(day.className).toContain('bg-status-positive-soft');

    await user.click(day);

    const summary = document.querySelector('[data-day-summary]') as HTMLElement;
    expect(within(summary).getByText('1 pago')).not.toBeNull();
    expect(within(summary).getByText('Pago 1')).not.toBeNull();
    expect(within(summary).getByText('11,00 €')).toHaveClass('text-status-positive-text');
  });

  it('distingue los pendientes y vencidos con su propio fondo', () => {
    renderCalendar({
      entries: [
        { ...entry(1), status: 'pending' },
        { ...entry(2), status: 'overdue' },
      ],
    });

    expect(
      screen.getByRole('button', { name: /01 dic 2026, 11,00/ }).className,
    ).toContain('bg-accent-soft');
    expect(
      screen.getByRole('button', { name: /02 dic 2026, 12,00/ }).className,
    ).toContain('bg-status-danger-soft');
  });

  it('alterna a la lista paginada y avanza en orden cronológico', async () => {
    const user = userEvent.setup();
    renderCalendar();

    await user.click(screen.getByRole('tab', { name: 'Lista' }));

    expect(screen.getByText(/Pagos 1–5 de 10/)).not.toBeNull();
    expect(screen.getByText('Pago 1')).not.toBeNull();
    expect(screen.queryByText('Pago 6')).toBeNull();

    await user.click(screen.getByRole('button', { name: 'Siguiente' }));

    expect(screen.getByText(/Pagos 6–10 de 10/)).not.toBeNull();
    expect(screen.getByText('Pago 6')).not.toBeNull();
    expect(screen.queryByText('Pago 1')).toBeNull();
    expect(screen.getByRole('button', { name: 'Siguiente' }).hasAttribute('disabled')).toBe(true);

    await user.click(screen.getByRole('button', { name: 'Anterior' }));
    expect(screen.getByText('Pago 1')).not.toBeNull();
  });

  it('arranca en el bloque del próximo pago y deja el historial hacia atrás', async () => {
    const user = userEvent.setup();
    renderCalendar({
      entries: [
        ...[1, 2, 3, 4, 5].map((index) => ({ ...entry(index), status: 'paid' as const })),
        { ...entry(6), status: 'pending' as const },
        { ...entry(7), status: 'paid' as const },
      ],
    });

    await user.click(screen.getByRole('tab', { name: 'Lista' }));

    expect(screen.getByText(/Pagos 6–7 de 7/)).not.toBeNull();
    expect(screen.getByText('Pago 6')).not.toBeNull();
    expect(screen.queryByText('Pago 1')).toBeNull();

    await user.click(screen.getByRole('button', { name: 'Anterior' }));

    expect(screen.getByText(/Pagos 1–5 de 7/)).not.toBeNull();
    expect(screen.getByText('Pago 1')).not.toBeNull();
    expect(screen.queryByText('Pago 6')).toBeNull();

    await user.click(screen.getByRole('button', { name: 'Siguiente' }));
    expect(screen.getByText('Pago 6')).not.toBeNull();
  });

  it('avisa de los pagos vencidos y permite cambiar la fecha base', async () => {
    const user = userEvent.setup();
    const { onChangeBaseDate } = renderCalendar({
      entries: [{ ...entry(1), status: 'overdue' }],
    });

    await user.click(screen.getByRole('tab', { name: 'Lista' }));
    expect(screen.getByText('11,00 €')).not.toBeNull();
    expect(screen.getByText('Vencido')).not.toBeNull();

    await user.click(screen.getByRole('button', { name: 'Cambiar fecha' }));
    expect(onChangeBaseDate).toHaveBeenCalledTimes(1);
  });

  it('muestra el estado vacío', () => {
    renderCalendar({ entries: [] });
    expect(screen.getByText('Sin pagos.')).not.toBeNull();
  });
});
