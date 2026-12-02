import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { UpcomingInstallments } from './upcoming-installments';

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-11-29T12:00:00'));
});

afterEach(() => {
  vi.useRealTimers();
});

const plan = {
  id: 'plan-1',
  accountId: 'acc-1',
  concept: 'Portátil',
  totalMinor: 90000,
  currency: 'EUR',
  installments: 6,
  paidInstallments: 2,
  firstDueDate: '2026-11-15',
  frequency: 'monthly' as const,
  createdAt: '2026-11-01T00:00:00.000Z',
};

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
            ...plan,
            id: 'plan-finished',
            concept: 'Terminado',
            paidInstallments: 2,
            finishedAt: '2026-03-01',
          },
        ]}
        emptyMessage="No tienes cuotas activas."
      />,
    );

    expect(screen.getByText('No tienes cuotas activas.')).toBeInTheDocument();
    expect(screen.queryByText('Terminado')).toBeNull();
  });

  it('cicla el progreso entre fracción, cuotas restantes y importe pagado', async () => {
    const user = userEvent.setup();
    render(<UpcomingInstallments plans={[plan]} />);

    expect(screen.getByText('Próxima: 150,00 € · 15 de enero de 2027')).toBeInTheDocument();
    expect(screen.queryByText(/Quedan 4 cuotas ·/)).toBeNull();

    await user.click(screen.getByRole('button', { name: /Progreso de Portátil: 2 de 6/ }));
    expect(
      screen.getByRole('button', { name: /Progreso de Portátil: Quedan 4 cuotas/ }),
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole('button', { name: /Progreso de Portátil: Quedan 4 cuotas/ }),
    );
    expect(
      screen.getByRole('button', { name: /Progreso de Portátil: 300,00\s*€ de 900,00\s*€/ }),
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole('button', { name: /Progreso de Portátil: 300,00\s*€ de 900,00\s*€/ }),
    );
    expect(
      screen.getByRole('button', { name: /Progreso de Portátil: 2 de 6/ }),
    ).toBeInTheDocument();
  });

  it('integra recurrentes sin barra de progreso', () => {
    render(
      <UpcomingInstallments
        plans={[]}
        recurrences={[
          {
            id: 'rec-1',
            accountId: 'acc-1',
            type: 'expense',
            amountMinor: 1299,
            currency: 'EUR',
            concept: 'Suscripción vídeo',
            category: 'Suscripciones',
            frequency: 'monthly',
            nextDate: '2026-12-04',
            createdAt: '2026-11-01T00:00:00.000Z',
          },
        ]}
        title="Próximos pagos"
      />,
    );

    expect(screen.getByRole('heading', { name: 'Próximos pagos' })).toBeInTheDocument();
    const link = screen.getByRole('link', { name: 'Ver detalle de Suscripción vídeo' });
    expect(link).toHaveAttribute('href', '/recurrentes/rec-1');
    expect(screen.getByText('Mensual')).toBeInTheDocument();
    expect(screen.getByText('Próxima: 12,99 € · 4 de diciembre de 2026')).toBeInTheDocument();
    expect(screen.queryByRole('progressbar')).toBeNull();
    expect(screen.getByText('1 pago activo')).toBeInTheDocument();
  });

  it('ordena planes y recurrentes por próxima fecha y respeta el límite', () => {
    render(
      <UpcomingInstallments
        plans={[plan]}
        recurrences={[
          {
            id: 'rec-1',
            accountId: 'acc-1',
            type: 'expense',
            amountMinor: 1299,
            currency: 'EUR',
            concept: 'Suscripción vídeo',
            category: 'Suscripciones',
            frequency: 'monthly',
            nextDate: '2026-12-04',
            createdAt: '2026-11-01T00:00:00.000Z',
          },
        ]}
        limit={1}
      />,
    );

    expect(screen.getByText('1 de 2 pagos activos')).toBeInTheDocument();
    expect(screen.getByText('Suscripción vídeo')).toBeInTheDocument();
    expect(screen.queryByText('Portátil')).toBeNull();
  });
});
