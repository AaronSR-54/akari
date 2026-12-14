import { render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Group, GroupSummary } from '@akari/domain';

const state = vi.hoisted(() => ({
  summaries: undefined as GroupSummary[] | undefined,
}));

vi.mock('@web/hooks', () => ({
  useGroupsOverview: () => state.summaries,
  useSettings: () => ({ displayName: 'Marta' }),
}));

vi.mock('next/link', () => ({
  default: ({
    href,
    children,
    ...props
  }: {
    href: string;
    children: React.ReactNode;
  }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

import { GroupsWidget } from '@web/components/groups-widget';

function group(id: string, name: string, members: string[]): Group {
  return {
    id,
    name,
    currency: 'EUR',
    members: members.map((memberName, index) => ({
      id: `${id}-${memberName.toLowerCase()}`,
      name: memberName,
      role: index === 0 ? 'admin' : 'editor',
    })),
    createdAt: '2026-11-01T00:00:00.000Z',
    updatedAt: '2026-11-01T00:00:00.000Z',
  };
}

function summary(
  source: Group,
  settlement: GroupSummary['settlement'],
  pendingTotalMinor: number,
): GroupSummary {
  return {
    group: source,
    expenses: [],
    transfers: [],
    settlement,
    pendingTotalMinor,
    memberNames: Object.fromEntries(
      source.members.map((member) => [member.id, member.name]),
    ),
    memberIncomes: {},
    memberAccountNames: {},
    status: pendingTotalMinor > 0 ? 'pending' : 'settled',
    settlementAccountName: null,
  };
}

const piso = group('grp-piso', 'Piso compartido', ['Marta', 'Ana']);
const viaje = group('grp-viaje', 'Viaje', ['Marta', 'Luis']);
const cena = group('grp-cena', 'Cena de equipo', ['Ana', 'Luis', 'Marta']);
const saldado = group('grp-saldado', 'Saldado', ['Marta', 'Ana']);

const pisoSummary = summary(
  piso,
  [{ fromMemberId: 'grp-piso-marta', toMemberId: 'grp-piso-ana', amountMinor: 5000 }],
  5000,
);
const viajeSummary = summary(
  viaje,
  [{ fromMemberId: 'grp-viaje-luis', toMemberId: 'grp-viaje-marta', amountMinor: 2000 }],
  2000,
);
const cenaSummary = summary(
  cena,
  [{ fromMemberId: 'grp-cena-luis', toMemberId: 'grp-cena-ana', amountMinor: 3000 }],
  3000,
);
const saldadoSummary = summary(saldado, [], 0);

beforeEach(() => {
  state.summaries = [saldadoSummary, cenaSummary, viajeSummary, pisoSummary];
});

describe('GroupsWidget', () => {
  it('prioriza lo que debes, muestra ambas direcciones y deja los saldados al final', () => {
    render(<GroupsWidget />);

    const pisoLink = screen.getByRole('link', { name: /Piso compartido/ });
    const viajeLink = screen.getByRole('link', { name: /Viaje/ });
    const cenaLink = screen.getByRole('link', { name: /Cena de equipo/ });

    expect(screen.getByText('Debes en total')).toBeVisible();
    expect(screen.getByText('Te deben en total')).toBeVisible();
    expect(within(pisoLink).getByText('Debes')).toBeVisible();
    expect(within(pisoLink).getByText('50,00 €')).toBeVisible();
    expect(within(pisoLink).getByText('Pagas a Ana')).toBeVisible();
    expect(within(pisoLink).getByText('Te deben')).toBeVisible();
    expect(within(pisoLink).getByText('0,00 €')).toBeVisible();

    expect(within(viajeLink).getByText('Te deben')).toBeVisible();
    expect(within(viajeLink).getByText('20,00 €')).toBeVisible();
    expect(within(viajeLink).getByText('Luis te debe')).toBeVisible();

    expect(within(cenaLink).getByText('Entre otros · sin transferencias tuyas')).toBeVisible();
    expect(within(cenaLink).getAllByText('0,00 €')).toHaveLength(2);

    expect(
      pisoLink.compareDocumentPosition(viajeLink) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(screen.queryByText('Saldado')).toBeNull();
    expect(screen.getByRole('link', { name: 'Ver todos' })).toHaveAttribute('href', '/grupos');
  });

  it('muestra las dos direcciones cuando un grupo tiene deudas en ambos sentidos', () => {
    const mixto = group('grp-mixto', 'Mixto', ['Marta', 'Ana', 'Luis']);
    state.summaries = [
      summary(
        mixto,
        [
          { fromMemberId: 'grp-mixto-marta', toMemberId: 'grp-mixto-ana', amountMinor: 3000 },
          { fromMemberId: 'grp-mixto-luis', toMemberId: 'grp-mixto-marta', amountMinor: 2000 },
        ],
        5000,
      ),
    ];
    render(<GroupsWidget />);

    const link = screen.getByRole('link', { name: /Mixto/ });
    expect(within(link).getByText('30,00 €')).toBeVisible();
    expect(within(link).getByText('20,00 €')).toBeVisible();
    expect(within(link).getByText('Pagas a Ana · Luis te debe')).toBeVisible();
  });

  it('pagina los grupos de uno en uno con puntos', () => {
    render(<GroupsWidget />);

    const dots = screen.getByRole('group', { name: 'Páginas de grupos' });
    expect(within(dots).getAllByRole('button')).toHaveLength(3);
    expect(within(dots).getByRole('button', { name: 'Ir a 1 de 3' })).toHaveAttribute(
      'aria-current',
      'true',
    );
  });

  it('limita los grupos visibles sin perder el enlace a la lista', () => {
    render(<GroupsWidget limit={2} />);

    expect(screen.getByRole('link', { name: /Piso compartido/ })).toBeVisible();
    expect(screen.getByRole('link', { name: /Viaje/ })).toBeVisible();
    expect(screen.queryByRole('link', { name: /Cena de equipo/ })).toBeNull();
    expect(screen.getByRole('link', { name: 'Ver todos' })).toBeVisible();
  });

  it('invita a crear un grupo cuando la libreta está vacía', () => {
    state.summaries = [];
    render(<GroupsWidget />);

    expect(screen.getByText(/Crea un grupo para repartir gastos/)).toBeVisible();
    expect(screen.getByRole('link', { name: 'Ir a grupos' })).toHaveAttribute('href', '/grupos');
  });

  it('usa la marca del perfil aunque el nombre no coincida', () => {
    const casa = group('grp-casa', 'Casa', ['Ana', 'Adriana']);
    casa.members[1] = { ...casa.members[1]!, isSelf: true };
    state.summaries = [
      summary(
        casa,
        [{ fromMemberId: 'grp-casa-adriana', toMemberId: 'grp-casa-ana', amountMinor: 1500 }],
        1500,
      ),
    ];
    render(<GroupsWidget />);

    const link = screen.getByRole('link', { name: /Casa/ });
    expect(within(link).getByText('Debes')).toBeVisible();
    expect(within(link).getByText('Pagas a Ana')).toBeVisible();
  });

  it('enseña los grupos saldados y los totales a cero cuando no hay liquidaciones pendientes', () => {
    state.summaries = [saldadoSummary];
    render(<GroupsWidget />);

    expect(screen.getByText('Al día')).toBeVisible();
    expect(screen.getByText('Debes en total')).toBeVisible();
    expect(screen.getByText('Te deben en total')).toBeVisible();

    const link = screen.getByRole('link', { name: /Saldado/ });
    expect(within(link).getAllByText('Saldado').length).toBeGreaterThan(0);
    expect(within(link).getAllByText('0,00 €')).toHaveLength(2);
  });

  it('muestra el esqueleto mientras llegan los resúmenes', () => {
    state.summaries = undefined;
    render(<GroupsWidget />);

    expect(screen.getByRole('status', { name: 'Cargando contenido' })).toBeInTheDocument();
  });
});
