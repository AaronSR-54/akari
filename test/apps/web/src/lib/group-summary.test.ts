import { describe, expect, it } from 'vitest';
import { formatMinor, type GroupSummary } from '@akari/domain';
import {
  counterpartSummary,
  groupSummaryRow,
  groupSummaryRows,
  sortGroupRows,
  sumGroupTotals,
} from '@web/lib/group-summary';

function summary(
  overrides: Partial<Omit<GroupSummary, 'group'>> & { id: string; name: string },
): GroupSummary {
  const group = {
    id: overrides.id,
    name: overrides.name,
    currency: 'EUR',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    members: [
      { id: 'me', name: 'Ana', role: 'admin' as const },
      { id: 'other', name: 'Luis', role: 'viewer' as const },
    ],
  };
  return {
    group,
    expenses: [],
    transfers: [],
    settlement: [],
    pendingTotalMinor: overrides.pendingTotalMinor ?? 0,
    memberNames: { me: 'Ana', other: 'Luis' },
    memberIncomes: {},
    memberAccountNames: {},
    status: 'settled',
    settlementAccountName: null,
    ...overrides,
  };
}

describe('group summary helpers', () => {
  it('resuelve la posición del perfil actual', () => {
    const row = groupSummaryRow(
      summary({
        id: 'g1',
        name: 'Piso',
        pendingTotalMinor: 2000,
        settlement: [{ fromMemberId: 'me', toMemberId: 'other', amountMinor: 2000 }],
      }),
      'Ana',
    );

    expect(row.memberId).toBe('me');
    expect(row.view.kind).toBe('owes');
    expect(row.position?.outgoingMinor).toBe(2000);
    expect(counterpartSummary(row)).toBe('Pagas a Luis');
  });

  it('ordena primero lo que se debe pagar y luego por nombre', () => {
    const settled = summary({ id: 'settled', name: 'Al día' });
    const owes = summary({
      id: 'owes',
      name: 'Zeta',
      pendingTotalMinor: 1000,
      settlement: [{ fromMemberId: 'me', toMemberId: 'other', amountMinor: 1000 }],
    });
    const rows = sortGroupRows(groupSummaryRows([settled, owes], 'Ana'));

    expect(rows.map((row) => row.summary.group.name)).toEqual(['Zeta', 'Al día']);
  });

  it('suma totales por divisa y oculta los vacíos salvo que se pida', () => {
    const pending = summary({
      id: 'g1',
      name: 'Piso',
      pendingTotalMinor: 1000,
      settlement: [{ fromMemberId: 'me', toMemberId: 'other', amountMinor: 1000 }],
    });
    const rows = groupSummaryRows([pending, summary({ id: 'g2', name: 'Al día' })], 'Ana');

    expect(sumGroupTotals(rows)).toEqual([
      { currency: 'EUR', incomingMinor: 0, outgoingMinor: 1000 },
    ]);
    expect(sumGroupTotals(rows, { includeZero: true })).toHaveLength(1);
  });

  it('describe una posición sin perfil reconocido', () => {
    const row = groupSummaryRow(
      summary({ id: 'g1', name: 'Piso', pendingTotalMinor: 300 }),
      'Desconocido',
    );

    expect(row.memberId).toBeNull();
    expect(counterpartSummary(row)).toBe(`Pendiente de liquidar · ${formatMinor(300, 'EUR')}`);
  });
});
