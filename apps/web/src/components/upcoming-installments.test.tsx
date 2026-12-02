import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { UpcomingInstallments } from './upcoming-installments';

describe('UpcomingInstallments', () => {
  it('mantiene la tarjeta con estado vacío y enlace a Pagos sin planes', () => {
    render(
      <UpcomingInstallments
        plans={[]}
        emptyMessage="No tienes cuotas activas."
        action={<a href="/pagos">Ver todos los pagos</a>}
      />,
    );

    expect(screen.getByRole('heading', { name: 'Próximas cuotas' })).toBeInTheDocument();
    expect(screen.getByText('No tienes cuotas activas.')).toBeInTheDocument();
    expect(screen.getByText('0 planes activos')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ver todos los pagos' })).toHaveAttribute(
      'href',
      '/pagos',
    );
    expect(screen.queryByRole('progressbar')).toBeNull();
  });

  it('no muestra planes finalizados', () => {
    render(
      <UpcomingInstallments
        plans={[
          {
            id: 'plan-finished',
            accountId: 'acc-1',
            concept: 'Terminado',
            totalMinor: 10000,
            currency: 'EUR',
            installments: 2,
            paidInstallments: 2,
            firstDueDate: '2026-01-01',
            frequency: 'monthly',
            finishedAt: '2026-03-01',
            createdAt: '2026-01-01T00:00:00.000Z',
          },
        ]}
        emptyMessage="No tienes cuotas activas."
      />,
    );

    expect(screen.getByText('No tienes cuotas activas.')).toBeInTheDocument();
    expect(screen.queryByText('Terminado')).toBeNull();
  });
});
