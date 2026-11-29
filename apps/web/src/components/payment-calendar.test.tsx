'use client';

import { render, screen } from '@testing-library/react';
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
      baseDate="2026-12-01"
      baseDateLabel="Primera cuota"
      onChangeBaseDate={onChangeBaseDate}
      emptyMessage="Sin pagos."
      {...overrides}
    />,
  );
  return { onChangeBaseDate };
}

describe('PaymentCalendar', () => {
  it('lista los pagos paginados con su importe en verde', async () => {
    const user = userEvent.setup();
    renderCalendar();

    expect(screen.getByText('1–6 de 10')).not.toBeNull();
    expect(screen.getByText('11,00 €')).toHaveClass('text-status-positive-text');
    expect(screen.queryByText('Pago 9')).toBeNull();

    await user.click(screen.getByRole('button', { name: 'Siguiente' }));

    expect(screen.getByText('7–10 de 10')).not.toBeNull();
    expect(screen.getByText('Pago 7')).not.toBeNull();
  });

  it('marca los días del calendario con el importe y lista el día elegido', async () => {
    const user = userEvent.setup();
    renderCalendar();

    await user.click(screen.getByRole('button', { name: 'Calendario' }));
    const day = screen.getByRole('button', { name: /01 dic 2026, 11,00/ });
    expect(day).toHaveTextContent('11,00');

    await user.click(day);
    expect(screen.getByText('Pago 1')).not.toBeNull();
    expect(screen.getByText('11,00 €')).not.toBeNull();
  });

  it('avisa de los pagos vencidos y permite cambiar la fecha base', async () => {
    const user = userEvent.setup();
    const { onChangeBaseDate } = renderCalendar({
      entries: [{ ...entry(1), status: 'overdue' }],
    });

    expect(screen.getByText('11,00 €')).toHaveClass('text-status-danger-text');
    await user.click(screen.getByRole('button', { name: 'Cambiar fecha' }));
    expect(onChangeBaseDate).toHaveBeenCalledTimes(1);
  });

  it('muestra el estado vacío', () => {
    renderCalendar({ entries: [] });
    expect(screen.getByText('Sin pagos.')).not.toBeNull();
  });
});
