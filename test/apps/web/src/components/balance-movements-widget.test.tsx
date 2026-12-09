import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { ComponentProps } from 'react';
import type { Movement } from '@akari/domain';
import { BalanceMovementsWidget } from '@web/components/balance-movements-widget';

class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}

vi.stubGlobal('ResizeObserver', ResizeObserverStub);

const movement = (id: string, concept: string): Movement => ({
  id,
  accountId: 'acc-1',
  type: 'expense',
  amountMinor: 1250,
  currency: 'EUR',
  date: '2026-11-20',
  concept,
  category: 'Ocio',
  createdAt: '2026-11-20T00:00:00.000Z',
});

function renderWidget(overrides: Partial<ComponentProps<typeof BalanceMovementsWidget>> = {}) {
  return render(
    <BalanceMovementsWidget
      currency="EUR"
      estimatedTotalMinor={1516085}
      currentTotalMinor={1300884}
      remainingDays={23}
      incomeMinor={335000}
      expenseMinor={150000}
      netMinor={185000}
      movements={[movement('m1', 'Cena'), movement('m2', 'Cine')]}
      bankIdFor={() => 'bbva'}
      onSelectMovement={() => {}}
      onAddMovement={() => {}}
      {...overrides}
    />,
  );
}

describe('widget de balance y movimientos', () => {
  it('arranca en los últimos movimientos y deja el balance en la segunda vista', () => {
    renderWidget();
    const carousel = screen.getByRole('group', { name: 'Últimos movimientos y balance' });
    expect(carousel.firstElementChild?.textContent).toContain('Últimos movimientos');
    expect(carousel.firstElementChild?.textContent).not.toContain('Balance del mes');
    expect(screen.getAllByRole('button', { name: /^Ir a/ })[0]).toHaveAttribute(
      'aria-current',
      'true',
    );

    fireEvent.click(screen.getAllByRole('button', { name: /^Ir a/ })[1]!);
    expect(carousel.lastElementChild?.textContent).toContain('Balance del mes');
    expect(screen.getByText('Saldo estimado')).toBeInTheDocument();
    expect(screen.getByText('15.160,85 €')).toBeInTheDocument();
    expect(screen.getByText(/Ahora:/)).toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Vistas del balance' })).toBeInTheDocument();
  });

  it('recorre las dos vistas con un carrusel paginado', () => {
    renderWidget();
    const dots = screen.getAllByRole('button', { name: /^Ir a/ });
    expect(dots).toHaveLength(2);
    fireEvent.click(dots[1]!);
    expect(dots[1]).toHaveAttribute('aria-current', 'true');
    expect(dots[0]).not.toHaveAttribute('aria-current');
  });

  it('muestra tres movimientos y conserva Ver todos', () => {
    renderWidget({
      movements: [
        movement('m1', 'Cena'),
        movement('m2', 'Cine'),
        movement('m3', 'Tercero'),
        movement('m4', 'Cuarto'),
      ],
    });
    expect(screen.getByText('Últimos movimientos')).toBeInTheDocument();
    expect(screen.getByText('Cena')).toBeInTheDocument();
    expect(screen.getByText('Cine')).toBeInTheDocument();
    expect(screen.getByText('Tercero')).toBeInTheDocument();
    expect(screen.queryByText('Cuarto')).toBeNull();
    expect(screen.getByRole('link', { name: 'Ver todos' })).toHaveAttribute(
      'href',
      '/movimientos',
    );
  });

  it('presenta el total estimado como saldo, cambio, media diaria y variación', () => {
    renderWidget();
    fireEvent.click(screen.getAllByRole('button', { name: /^Ir a/ })[1]!);

    expect(screen.getByText('Saldo estimado')).toBeInTheDocument();
    expect(screen.getByText('15.160,85 €')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Cambiar la vista del balance/ }));
    expect(screen.getByText('Cambio previsto')).toBeInTheDocument();
    expect(screen.getByText('+2.152,01 €')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Cambiar la vista del balance/ }));
    expect(screen.getByText('Media diaria')).toBeInTheDocument();
    expect(screen.getByText('+93,57 €')).toBeInTheDocument();
    expect(screen.getByText(/Quedan 23 días de mes/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Cambiar la vista del balance/ }));
    expect(screen.getByText('Variación prevista')).toBeInTheDocument();
    expect(screen.getByText(/\+16,5/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Cambiar la vista del balance/ }));
    expect(screen.getByText('Saldo estimado')).toBeInTheDocument();
  });

  it('resume ingresos, gastos y neto del mes bajo la cifra principal', () => {
    renderWidget();
    fireEvent.click(screen.getAllByRole('button', { name: /^Ir a/ })[1]!);

    expect(screen.getByText('Ingresos del mes')).toBeInTheDocument();
    expect(screen.getByText('+3.350,00 €')).toBeInTheDocument();
    expect(screen.getByText('Gastos del mes')).toBeInTheDocument();
    expect(screen.getByText('−1.500,00 €')).toBeInTheDocument();
    expect(screen.getByText('Neto del mes')).toBeInTheDocument();
    expect(screen.getByText('+1.850,00 €')).toBeInTheDocument();
  });

  it('oculta el resumen del mes cuando no recibe los totales', () => {
    renderWidget({ incomeMinor: undefined, expenseMinor: undefined, netMinor: undefined });
    fireEvent.click(screen.getAllByRole('button', { name: /^Ir a/ })[1]!);

    expect(screen.queryByText('Ingresos del mes')).toBeNull();
    expect(screen.queryByText('Neto del mes')).toBeNull();
  });

  it('muestra el estado vacío con la acción de añadir un movimiento', () => {
    const onAdd = vi.fn();
    renderWidget({ movements: [], onAddMovement: onAdd });
    expect(screen.getByText(/Todavía no hay movimientos/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Añadir movimiento' }));
    expect(onAdd).toHaveBeenCalledTimes(1);
  });
});
