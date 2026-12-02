import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { InstallmentPlan } from '@akari/domain';

const fit = vi.hoisted(() => ({ count: 2 }));

vi.mock('../lib/use-fit-count', () => ({ useFitCount: () => fit.count }));

import { UpcomingInstallments } from './upcoming-installments';

function plan(id: string, concept: string, firstDueDate: string): InstallmentPlan {
  return {
    id,
    accountId: 'acc-1',
    concept,
    totalMinor: 120000,
    currency: 'EUR',
    installments: 6,
    paidInstallments: 2,
    firstDueDate,
    frequency: 'monthly',
    createdAt: '2026-01-01T00:00:00.000Z',
  };
}

beforeEach(() => {
  fit.count = 2;
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: query.includes('min-width: 1024px'),
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
});

describe('próximas cuotas', () => {
  it('muestra el vacío compacto en escritorio y lo oculta en móvil sin planes', () => {
    const { container } = render(
      <UpcomingInstallments plans={[]} emptyMessage="Sin cuotas" hideEmptyOnMobile />,
    );
    expect(screen.getByText('Sin cuotas')).toBeInTheDocument();
    expect(container.querySelector('section')?.className).toContain('hidden lg:block');
  });

  it('no renderiza nada sin planes cuando no hay mensaje de vacío', () => {
    const { container } = render(<UpcomingInstallments plans={[]} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('ordena primero los planes atrasados', () => {
    render(
      <UpcomingInstallments
        plans={[
          plan('future', 'Portátil', '2026-11-29'),
          plan('overdue', 'Móvil', '2020-01-01'),
        ]}
      />,
    );
    const rows = screen.getAllByRole('link', { name: /Ver detalle de/ });
    expect(rows[0]).toHaveTextContent('Móvil');
    expect(rows[1]).toHaveTextContent('Portátil');
  });

  it('en escritorio muestra tres cuotas por página', () => {
    render(
      <UpcomingInstallments
        plans={[
          plan('a', 'Uno', '2026-11-29'),
          plan('b', 'Dos', '2026-12-29'),
          plan('c', 'Tres', '2027-01-29'),
          plan('d', 'Cuatro', '2027-02-28'),
        ]}
        fitToHeight
      />,
    );
    expect(screen.getAllByRole('link', { name: /Ver detalle de/ })).toHaveLength(4);
    expect(screen.getByRole('group', { name: 'Planes de cuotas' })).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /^Ir a/ })).toHaveLength(2);
  });

  it('en móvil limita a cuatro planes y los recorre con un carrusel paginado', () => {
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: false,
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    }));
    render(
      <UpcomingInstallments
        plans={[
          plan('a', 'Uno', '2026-11-29'),
          plan('b', 'Dos', '2026-12-29'),
          plan('c', 'Tres', '2027-01-29'),
          plan('d', 'Cuatro', '2027-02-28'),
          plan('e', 'Cinco', '2027-03-29'),
        ]}
        mobileLimit={4}
      />,
    );
    expect(screen.getAllByRole('link', { name: /Ver detalle de/ })).toHaveLength(4);
    expect(screen.getByRole('group', { name: 'Planes de cuotas' })).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /^Ir a/ })).toHaveLength(2);
  });

  it('respeta el máximo de planes cuando no se ajusta a la altura', () => {
    render(
      <UpcomingInstallments
        plans={[
          plan('a', 'Uno', '2026-11-29'),
          plan('b', 'Dos', '2026-12-29'),
          plan('c', 'Tres', '2027-01-29'),
        ]}
        limit={2}
      />,
    );
    expect(screen.getAllByRole('link', { name: /Ver detalle de/ })).toHaveLength(2);
  });
});
