import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { InstallmentPlan, Recurrence } from '@akari/domain';

const fit = vi.hoisted(() => ({ count: 2 }));

vi.mock('@web/hooks/layout/use-fit-count', () => ({ useFitCount: () => fit.count }));

import { UpcomingInstallments } from '@web/components/upcoming-installments';

const plan: InstallmentPlan = {
  id: 'plan-1',
  accountId: 'acc-1',
  concept: 'Portátil',
  totalMinor: 90000,
  currency: 'EUR',
  installments: 6,
  paidInstallments: 2,
  firstDueDate: '2026-11-15',
  frequency: 'monthly',
  createdAt: '2026-11-01T00:00:00.000Z',
};

const recurrence: Recurrence = {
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
};

function stubMatch(desktop: boolean) {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: desktop && query.includes('min-width: 1024px'),
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
}

function makePlan(id: string, concept: string, firstDueDate: string): InstallmentPlan {
  return {
    ...plan,
    id,
    concept,
    firstDueDate,
    paidInstallments: 0,
  };
}

beforeEach(() => {
  fit.count = 2;
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-11-29T12:00:00'));
  stubMatch(true);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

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

  it('no renderiza nada sin planes cuando no hay mensaje de vacío', () => {
    const { container } = render(<UpcomingInstallments plans={[]} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('oculta el vacío en móvil cuando se pide', () => {
    stubMatch(false);
    const { container } = render(
      <UpcomingInstallments plans={[]} emptyMessage="Sin cuotas" hideEmptyOnMobile />,
    );
    expect(screen.getByText('Sin cuotas')).toBeInTheDocument();
    expect(container.querySelector('section')?.className).toContain('hidden md:block');
  });

  it('no muestra planes finalizados', () => {
    render(
      <UpcomingInstallments
        plans={[
          {
            ...plan,
            id: 'plan-finished',
            concept: 'Terminado',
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

    const tile = document.querySelector('time[datetime="2027-01-15"]');
    expect(tile).toHaveAttribute('aria-label', '15 de enero de 2027');
    expect(screen.getByText('150,00 €')).toBeInTheDocument();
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
    render(<UpcomingInstallments plans={[]} recurrences={[recurrence]} title="Próximos pagos" />);

    expect(screen.getByRole('heading', { name: 'Próximos pagos' })).toBeInTheDocument();
    const link = screen.getByRole('link', { name: 'Ver detalle de Suscripción vídeo' });
    expect(link).toHaveAttribute('href', '/recurrentes/rec-1');
    expect(screen.getByText('Mensual')).toBeInTheDocument();
    const tile = document.querySelector('time[datetime="2026-12-04"]');
    expect(tile).toHaveAttribute('aria-label', '4 de diciembre de 2026');
    expect(screen.getByText('12,99 €')).toBeInTheDocument();
    expect(screen.queryByRole('progressbar')).toBeNull();
    expect(screen.getByText('1 pago activo')).toBeInTheDocument();
  });

  it('ordena planes y recurrentes por próxima fecha y respeta el límite', () => {
    render(<UpcomingInstallments plans={[plan]} recurrences={[recurrence]} limit={1} />);

    expect(screen.getByText('1 de 2 pagos activos')).toBeInTheDocument();
    expect(screen.getAllByText('Suscripción vídeo').length).toBeGreaterThan(0);
    expect(screen.queryByText('Portátil')).toBeNull();
  });

  it('ordena primero los pagos atrasados', () => {
    render(
      <UpcomingInstallments
        plans={[
          makePlan('future', 'Portátil', '2026-11-29'),
          makePlan('overdue', 'Móvil', '2020-01-01'),
        ]}
      />,
    );
    const rows = screen.getAllByRole('link', { name: /Ver detalle de/ });
    expect(rows[0]).toHaveTextContent('Móvil');
    expect(rows[1]).toHaveTextContent('Portátil');
  });

  it('en escritorio muestra cuatro pagos por página y pagina todos', () => {
    render(
      <UpcomingInstallments
        plans={[
          makePlan('a', 'Uno', '2026-11-29'),
          makePlan('b', 'Dos', '2026-12-29'),
          makePlan('c', 'Tres', '2027-01-29'),
          makePlan('d', 'Cuatro', '2027-02-28'),
          makePlan('e', 'Cinco', '2027-03-29'),
        ]}
        fitToHeight
      />,
    );
    expect(screen.getAllByRole('link', { name: /Ver detalle de/ })).toHaveLength(5);
    const carousel = screen.getByRole('group', { name: 'Próximos pagos en carrusel' });
    const pages = Array.from(carousel.children) as HTMLElement[];
    expect(pages).toHaveLength(2);
    expect(within(pages[0]!).getAllByRole('link', { name: /Ver detalle de/ })).toHaveLength(4);
    expect(within(pages[1]!).getAllByRole('link', { name: /Ver detalle de/ })).toHaveLength(1);
    expect(screen.getAllByRole('button', { name: /^Ir a/ })).toHaveLength(2);
  });

  it('alinea cada página del carrusel con el padding de la tarjeta', () => {
    render(<UpcomingInstallments plans={[plan]} recurrences={[recurrence]} />);

    const carousel = screen.getByRole('group', { name: 'Próximos pagos en carrusel' });
    const pages = Array.from(carousel.children) as HTMLElement[];
    expect(pages.length).toBeGreaterThan(0);
    for (const page of pages) expect(page.className).toContain('px-6');
  });

  it('en móvil limita a cuatro pagos y los recorre con un carrusel paginado', () => {
    stubMatch(false);
    render(
      <UpcomingInstallments
        plans={[
          makePlan('a', 'Uno', '2026-11-29'),
          makePlan('b', 'Dos', '2026-12-29'),
          makePlan('c', 'Tres', '2027-01-29'),
          makePlan('d', 'Cuatro', '2027-02-28'),
          makePlan('e', 'Cinco', '2027-03-29'),
        ]}
        mobileLimit={4}
      />,
    );
    expect(screen.getAllByRole('link', { name: /Ver detalle de/ })).toHaveLength(4);
    expect(screen.getByRole('group', { name: 'Próximos pagos en carrusel' })).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /^Ir a/ })).toHaveLength(2);
  });

  it('en móvil sin tope recorre todos los pagos de dos en dos', () => {
    stubMatch(false);
    render(
      <UpcomingInstallments
        plans={[
          makePlan('a', 'Uno', '2026-11-29'),
          makePlan('b', 'Dos', '2026-12-29'),
          makePlan('c', 'Tres', '2027-01-29'),
          makePlan('d', 'Cuatro', '2027-02-28'),
          makePlan('e', 'Cinco', '2027-03-29'),
        ]}
      />,
    );
    expect(screen.getAllByRole('link', { name: /Ver detalle de/ })).toHaveLength(5);
    expect(screen.getAllByRole('button', { name: /^Ir a/ })).toHaveLength(3);
  });

  it('respeta el máximo de pagos cuando no se ajusta a la altura', () => {
    render(
      <UpcomingInstallments
        plans={[
          makePlan('a', 'Uno', '2026-11-29'),
          makePlan('b', 'Dos', '2026-12-29'),
          makePlan('c', 'Tres', '2027-01-29'),
        ]}
        limit={2}
      />,
    );
    expect(screen.getAllByRole('link', { name: /Ver detalle de/ })).toHaveLength(2);
  });

  it('sin showCalendar no ofrece el cambio de vista', () => {
    render(<UpcomingInstallments plans={[plan]} recurrences={[recurrence]} />);

    expect(
      screen.queryByRole('button', { name: 'Ver calendario de próximos pagos' }),
    ).toBeNull();
  });

  it('compacta el importe en la celda del calendario y conserva el exacto en el detalle', async () => {
    const user = userEvent.setup();
    render(
      <UpcomingInstallments
        plans={[]}
        recurrences={[
          { ...recurrence, amountMinor: 123456, concept: 'Hipoteca', nextDate: '2026-11-30' },
        ]}
        title="Próximos pagos"
        showCalendar
      />,
    );

    await user.click(
      screen.getByRole('button', { name: 'Ver calendario de próximos pagos' }),
    );

    const day = screen.getByRole('button', { name: /30 nov 2026, 1\.234,56/ });
    expect(day).toHaveTextContent('1,2k');
    expect(screen.getAllByText('1.234,56 €').length).toBeGreaterThan(0);
  });

  it('alterna entre lista y calendario con detalle lateral', async () => {
    const user = userEvent.setup();
    render(
      <UpcomingInstallments
        plans={[]}
        recurrences={[{ ...recurrence, nextDate: '2026-11-30' }]}
        title="Próximos pagos"
        showCalendar
      />,
    );

    const toCalendar = screen.getByRole('button', {
      name: 'Ver calendario de próximos pagos',
    });
    expect(toCalendar).toHaveTextContent('Calendario');

    await user.click(toCalendar);
    expect(screen.getByText('Próximo pago')).toBeInTheDocument();
    expect(screen.getAllByText('Suscripción vídeo').length).toBeGreaterThan(0);

    await user.click(screen.getByRole('button', { name: /30 nov 2026/ }));
    expect(screen.getAllByText('Suscripción vídeo').length).toBeGreaterThan(0);

    await user.click(screen.getByRole('button', { name: 'Ver próximo pago' }));
    expect(screen.getByText('Próximo pago')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Ver lista de próximos pagos' }));
    expect(
      screen.getByRole('group', { name: 'Próximos pagos en carrusel' }),
    ).toBeInTheDocument();
  });
});
