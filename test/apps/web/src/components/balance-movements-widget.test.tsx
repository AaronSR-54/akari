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
      netMinor={215201}
      currency="EUR"
      estimatedTotal="15.898,84 €"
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
    expect(screen.getByText('+2.152,01 €')).toBeInTheDocument();
    expect(screen.getByText(/Saldo total estimado a fin de mes/)).toBeInTheDocument();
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

  it('limita la vista de movimientos a dos filas y conserva Ver todos', () => {
    renderWidget({
      movements: [
        movement('m1', 'Cena'),
        movement('m2', 'Cine'),
        movement('m3', 'Tercero'),
      ],
    });
    expect(screen.getByText('Últimos movimientos')).toBeInTheDocument();
    expect(screen.getByText('Cena')).toBeInTheDocument();
    expect(screen.getByText('Cine')).toBeInTheDocument();
    expect(screen.queryByText('Tercero')).toBeNull();
    expect(screen.getByRole('link', { name: 'Ver todos' })).toHaveAttribute(
      'href',
      '/movimientos',
    );
  });

  it('muestra el estado vacío con la acción de añadir un movimiento', () => {
    const onAdd = vi.fn();
    renderWidget({ movements: [], onAddMovement: onAdd });
    expect(screen.getByText(/Todavía no hay movimientos/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Añadir movimiento' }));
    expect(onAdd).toHaveBeenCalledTimes(1);
  });
});
