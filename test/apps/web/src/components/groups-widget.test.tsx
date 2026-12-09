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
  it('prioriza lo que debes, muestra tu posición y oculta los grupos saldados', () => {
    render(<GroupsWidget />);

    const pisoLink = screen.getByRole('link', { name: /Piso compartido/ });
    const viajeLink = screen.getByRole('link', { name: /Viaje/ });
    const cenaLink = screen.getByRole('link', { name: /Cena de equipo/ });

    expect(within(pisoLink).getByText('Debes')).toBeVisible();
    expect(within(pisoLink).getByText('Tú pagas a Ana')).toBeVisible();
    expect(within(pisoLink).getByText('50,00 €')).toBeVisible();
    expect(within(viajeLink).getByText('Te deben')).toBeVisible();
    expect(within(viajeLink).getByText('Luis te paga')).toBeVisible();
    expect(within(viajeLink).getByText('20,00 €')).toBeVisible();
    expect(within(cenaLink).getByText('Entre otros')).toBeVisible();
    expect(within(cenaLink).getByText('Sin tu parte')).toBeVisible();
    expect(
      pisoLink.compareDocumentPosition(viajeLink) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(screen.queryByText('Saldado')).toBeNull();
    expect(screen.getByRole('link', { name: 'Ver todos' })).toHaveAttribute('href', '/grupos');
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

  it('resume que todo está saldado cuando no hay liquidaciones pendientes', () => {
    state.summaries = [saldadoSummary];
    render(<GroupsWidget />);

    expect(screen.getByText(/Todo saldado/)).toBeVisible();
  });

  it('muestra el esqueleto mientras llegan los resúmenes', () => {
    state.summaries = undefined;
    render(<GroupsWidget />);

    expect(screen.getByRole('status', { name: 'Cargando contenido' })).toBeInTheDocument();
  });
});
