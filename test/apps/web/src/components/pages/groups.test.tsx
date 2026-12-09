import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Group, GroupSummary } from '@akari/domain';

const state = vi.hoisted(() => ({
  summaries: undefined as GroupSummary[] | undefined,
}));

vi.mock('@web/hooks', () => ({
  useGroupsOverview: () => state.summaries,
  useSettings: () => ({ shellMode: 'sidebar' }),
}));

vi.mock('@web/components/group-dialog', () => ({
  GroupDialog: ({ open, onClose }: { open: boolean; onClose: () => void }) =>
    open ? (
      <div role="dialog">
        Nuevo grupo
        <button type="button" onClick={onClose}>
          Cerrar
        </button>
      </div>
    ) : null,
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

import { GroupsScreen } from '@web/components/pages/groups';

const group: Group = {
  id: 'group-1',
  name: 'Piso',
  currency: 'EUR',
  members: [
    { id: 'm-1', name: 'Ana', role: 'admin' },
    { id: 'm-2', name: 'Luis', role: 'editor' },
  ],
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

const second: Group = {
  ...group,
  id: 'group-2',
  name: 'Viaje',
  currency: 'USD',
  members: [{ id: 'm-3', name: 'Eva', role: 'admin' }],
};

function summary(overrides: Partial<GroupSummary>): GroupSummary {
  return {
    group,
    expenses: [],
    transfers: [],
    settlement: [],
    pendingTotalMinor: 0,
    memberNames: {},
    memberIncomes: {},
    memberAccountNames: {},
    status: 'settled',
    settlementAccountName: null,
    ...overrides,
  } as unknown as GroupSummary;
}

beforeEach(() => {
  state.summaries = [];
});

describe('GroupsScreen', () => {
  it('muestra la pantalla de carga mientras llegan los grupos', () => {
    state.summaries = undefined;
    render(<GroupsScreen />);

    expect(screen.getByRole('status', { name: 'Cargando contenido' })).toBeInTheDocument();
  });

  it('invita a crear el primer grupo', async () => {
    const user = userEvent.setup();
    render(<GroupsScreen />);

    expect(screen.getByText('Todavía no hay grupos')).toBeInTheDocument();

    await user.click(screen.getAllByRole('button', { name: 'Crear grupo' })[0]!);
    expect(screen.getByRole('dialog')).toHaveTextContent('Nuevo grupo');
  });

  it('usa la marca del perfil aunque el nombre no coincida', () => {
    const marked: Group = {
      ...group,
      members: [...group.members, { id: 'm-3', name: 'Adriana', role: 'editor', isSelf: true }],
    };
    state.summaries = [
      summary({
        group: marked,
        status: 'pending',
        pendingTotalMinor: 2500,
        settlement: [{ fromMemberId: 'm-3', toMemberId: 'm-1', amountMinor: 2500 }],
        memberNames: { 'm-1': 'Ana' },
      }),
    ];
    render(<GroupsScreen />);

    const link = screen.getByRole('link', { name: /Piso/ });
    expect(within(link).getByText('Debes')).toBeInTheDocument();
    expect(within(link).getByText(/25,00/)).toBeInTheDocument();
    expect(within(link).getByText('Pagas a Ana')).toBeInTheDocument();
    expect(screen.getByText('Debes en total')).toBeInTheDocument();
  });

  it('lista los grupos con su resumen y enlace', () => {
    state.summaries = [
      summary({ status: 'pending', pendingTotalMinor: 12345 }),
      summary({ group: second }),
    ];
    render(<GroupsScreen />);

    expect(screen.getAllByRole('heading', { name: 'Grupos' }).length).toBeGreaterThan(0);
    expect(screen.getByText('2 grupos')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Piso' })).toBeInTheDocument();
    expect(screen.getByText('2 miembros · EUR')).toBeInTheDocument();
    expect(screen.getByText('1 miembro · USD')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Piso/ })).toHaveAttribute('href', '/grupos/group-1');
    expect(screen.getByText(/Pendiente de liquidar/)).toBeInTheDocument();
    expect(screen.getByText('Saldado')).toBeInTheDocument();
    expect(screen.getByText(/123,45/)).toBeInTheDocument();
  });

  it('muestra lo que debes en cada grupo y el balance global', () => {
    const withMarta: Group = {
      ...group,
      members: [...group.members, { id: 'm-4', name: 'Marta', role: 'editor' }],
    };
    state.summaries = [
      summary({
        group: withMarta,
        memberNames: { 'm-1': 'Ana' },
        settlement: [{ fromMemberId: 'm-4', toMemberId: 'm-1', amountMinor: 12345 }],
        pendingTotalMinor: 12345,
      }),
    ];
    render(<GroupsScreen />);

    const link = screen.getByRole('link', { name: /Piso/ });
    expect(within(link).getByText('Debes')).toBeInTheDocument();
    expect(within(link).getByText(/123,45/)).toBeInTheDocument();
    expect(within(link).getByText('Pagas a Ana')).toBeInTheDocument();
    expect(screen.getByText('Debes en total')).toBeInTheDocument();
    expect(screen.getByText('Te deben en total')).toBeInTheDocument();
    expect(screen.queryByText('Pendiente de liquidar')).not.toBeInTheDocument();
  });

  it('ordena primero lo que debes y deja los saldados al final', () => {
    state.summaries = [
      summary({ group: second }),
      summary({
        status: 'pending',
        pendingTotalMinor: 5000,
        settlement: [{ fromMemberId: 'm-3', toMemberId: 'm-1', amountMinor: 5000 }],
        memberNames: { 'm-1': 'Ana' },
      }),
    ];
    render(<GroupsScreen />);

    const links = screen.getAllByRole('link');
    const piso = links.findIndex((link) => link.textContent?.includes('Piso'));
    const viaje = links.findIndex((link) => link.textContent?.includes('Viaje'));
    expect(piso).toBeGreaterThanOrEqual(0);
    expect(viaje).toBeGreaterThan(piso);
  });

  it('resume que todo está saldado cuando no hay liquidaciones pendientes', () => {
    state.summaries = [summary({ group: second })];
    render(<GroupsScreen />);

    expect(screen.getByText('Al día')).toBeInTheDocument();
    expect(screen.getByText(/Todo saldado/)).toBeInTheDocument();
    expect(screen.getByText('Saldado')).toBeInTheDocument();
  });

  it('abre el diálogo de alta y lo cierra', async () => {
    state.summaries = [summary({ group: second })];
    const user = userEvent.setup();
    render(<GroupsScreen />);

    await user.click(screen.getAllByRole('button', { name: 'Crear grupo' })[0]!);
    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByText('Nuevo grupo')).toBeInTheDocument();

    await user.click(within(dialog).getByRole('button', { name: 'Cerrar' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
