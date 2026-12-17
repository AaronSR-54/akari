'use client';

import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi, afterEach, beforeEach } from 'vitest';
import type { PaymentCalendarEntry } from '@web/components/payment-calendar';

vi.mock('@akari/ui', async () => {
  const actual = await vi.importActual<typeof import('@akari/ui')>('@akari/ui');
  return { ...actual, useToast: () => ({ toast: vi.fn() }) };
});

import { PaymentCalendar, paymentDayBadges } from '@web/components/payment-calendar';

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-11-29T12:00:00'));
});

afterEach(() => {
  vi.useRealTimers();
});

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
  const onEdit = vi.fn();
  render(
    <PaymentCalendar
      entries={entries}
      onEdit={onEdit}
      emptyMessage="Sin pagos."
      {...overrides}
    />,
  );
  return { onEdit };
}

describe('paymentDayBadges', () => {
  it('acumula por divisa, conserva la precedencia de tonos y mantiene el detalle', () => {
    const badges = paymentDayBadges([
      { ...entry(1), status: 'paid', amountMinor: 1000, currency: 'EUR' },
      { ...entry(1), id: 'entry-usd', status: 'pending', amountMinor: 500, currency: 'USD' },
      { ...entry(1), id: 'entry-overdue', status: 'overdue', amountMinor: 200, currency: 'EUR' },
    ]);

    const badge = badges['2026-12-01'];
    expect(badge?.tone).toBe('danger');
    expect(badge?.label.replace(/\s+/g, ' ')).toBe('12 € · 5,00 US$');
    expect(badge?.details).toHaveLength(3);
    expect(badge?.details?.map((detail) => detail.id)).toEqual([
      'entry-1',
      'entry-usd',
      'entry-overdue',
    ]);
  });
});

describe('PaymentCalendar', () => {
  it('muestra Editar en la cabecera cuando se pasa onEdit', async () => {
    const user = userEvent.setup();
    const { onEdit } = renderCalendar();

    await user.click(screen.getByRole('button', { name: 'Editar' }));

    expect(onEdit).toHaveBeenCalledTimes(1);
  });

  it('no muestra Editar si no se pasa onEdit', () => {
    renderCalendar({ onEdit: undefined });
    expect(screen.queryByRole('button', { name: 'Editar' })).toBeNull();
  });

  it('abre en el calendario y resume el día con el próximo pago', () => {
    renderCalendar();

    expect(screen.getByRole('heading', { name: 'Calendario de pagos' })).not.toBeNull();
    const grid = screen.getByRole('grid', { name: 'Diciembre 2026' });
    expect(grid).not.toBeNull();
    const hollow = grid.closest('[data-calendar-filter]');
    expect(hollow?.className).toContain('bg-surface-sunken');
    expect(hollow?.className).toContain('p-4');
    const animated = grid.closest('[data-animated-height]');
    expect(animated?.className).toContain('transition-[height]');
    expect(animated?.className).toContain('duration-slow');
    expect(animated?.className).toContain('motion-reduce:transition-none');
    expect(screen.getAllByText('1 de diciembre de 2026').length).toBeGreaterThan(0);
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

  it('oculta en la lista los pagos ya pasados y los deja en el calendario', async () => {
    const user = userEvent.setup();
    renderCalendar({
      entries: [
        { ...entry(1), status: 'paid' as const },
        { ...entry(2), status: 'overdue' as const, date: '2020-01-02' },
        { ...entry(3), status: 'pending' as const },
      ],
    });

    expect(screen.getByRole('button', { name: /02 ene 2020/ })).not.toBeNull();

    await user.click(screen.getByRole('tab', { name: 'Lista' }));

    expect(screen.getByText(/Pagos 1–1 de 1/)).not.toBeNull();
    expect(screen.getByText('Pago 3')).not.toBeNull();
    expect(screen.queryByText('Pago 1')).toBeNull();
    expect(screen.queryByText('Pago 2')).toBeNull();
  });

  it('avisa de los pagos vencidos', async () => {
    const user = userEvent.setup();
    renderCalendar({
      entries: [{ ...entry(1), status: 'overdue' }],
    });

    await user.click(screen.getByRole('tab', { name: 'Lista' }));
    expect(screen.getByText('11,00 €')).not.toBeNull();
    expect(screen.getByText('Vencido')).not.toBeNull();
  });

  it('compacta el importe en la celda y conserva el exacto en el resumen y el tooltip', () => {
    renderCalendar({
      entries: [{ ...entry(1), amountMinor: 123456, status: 'pending' }],
    });

    const day = screen.getByRole('button', { name: /01 dic 2026, 1\.234,56/ });
    expect(day).toHaveTextContent('1,2k €');
    const summary = document.querySelector('[data-day-summary]') as HTMLElement;
    expect(within(summary).getByText('1.234,56 €').textContent).toContain('1.234,56');
    const tooltip = document.getElementById(
      day.getAttribute('aria-describedby') ?? '',
    ) as HTMLElement;
    expect(within(tooltip).getByText('1.234,56 €')).toBeInTheDocument();
  });

  it('muestra el estado vacío', () => {
    renderCalendar({ entries: [] });
    expect(screen.getByText('Sin pagos.')).not.toBeNull();
  });
});
