import {
  formatMinor,
  memberSettlementPosition,
  resolveCurrentMember,
  type GroupSummary,
  type MemberSettlementPosition,
} from '@akari/domain';
import type { BadgeTone } from '@akari/ui';
import {
  groupPositionView,
  type GroupPositionKind,
  type GroupPositionView,
} from './group-position';

export type GroupSummaryRow = {
  summary: GroupSummary;
  view: GroupPositionView;
  position: MemberSettlementPosition | null;
  memberId: string | null;
};

export type GroupTotalsEntry = {
  currency: string;
  incomingMinor: number;
  outgoingMinor: number;
};

/** Lo que se debe pagar va primero; los saldados, al final. */
const positionPriority: Record<GroupPositionKind, number> = {
  owes: 0,
  owed: 1,
  others: 2,
  unresolved: 3,
  settled: 4,
};

export function groupSummaryRow(summary: GroupSummary, profileName: string): GroupSummaryRow {
  const member = resolveCurrentMember(summary.group, profileName);
  const position = member ? memberSettlementPosition(summary.settlement, member.id) : null;
  return {
    summary,
    view: groupPositionView({ position, pendingTotalMinor: summary.pendingTotalMinor }),
    position,
    memberId: member?.id ?? null,
  };
}

export function groupSummaryRows(
  summaries: GroupSummary[],
  profileName: string,
): GroupSummaryRow[] {
  return summaries.map((summary) => groupSummaryRow(summary, profileName));
}

export function sortGroupRows(rows: GroupSummaryRow[]): GroupSummaryRow[] {
  return [...rows].sort(
    (a, b) =>
      positionPriority[a.view.kind] - positionPriority[b.view.kind] ||
      a.summary.group.name.localeCompare(b.summary.group.name, 'es'),
  );
}

export function groupPositionBadgeTone(kind: GroupPositionKind): BadgeTone {
  switch (kind) {
    case 'owes':
    case 'unresolved':
      return 'warning';
    case 'owed':
    case 'settled':
      return 'positive';
    case 'others':
      return 'info';
  }
}

export function sumGroupTotals(
  rows: GroupSummaryRow[],
  { includeZero = false }: { includeZero?: boolean } = {},
): GroupTotalsEntry[] {
  const totals = new Map<string, GroupTotalsEntry>();
  for (const row of rows) {
    const currency = row.summary.group.currency;
    const current = totals.get(currency) ?? { currency, incomingMinor: 0, outgoingMinor: 0 };
    if (row.position) {
      current.incomingMinor += row.position.incomingMinor;
      current.outgoingMinor += row.position.outgoingMinor;
    }
    totals.set(currency, current);
  }
  return [...totals.values()].filter(
    (entry) => includeZero || entry.incomingMinor > 0 || entry.outgoingMinor > 0,
  );
}

function joinNames(names: string[]): string {
  const unique = [...new Set(names.filter(Boolean))];
  if (unique.length === 0) return 'los demás miembros';
  if (unique.length === 1) return unique[0]!;
  return `${unique.slice(0, -1).join(', ')} y ${unique.at(-1)}`;
}

export function counterpartSummary({
  summary,
  view,
  position,
  memberId,
}: GroupSummaryRow): string {
  if (!memberId || !position) {
    return view.kind === 'unresolved'
      ? `Pendiente de liquidar · ${formatMinor(view.amountMinor, summary.group.currency)}`
      : 'Sin tu parte';
  }
  if (view.kind === 'others') return 'Entre otros · sin transferencias tuyas';

  const outgoing = summary.settlement
    .filter((transfer) => transfer.fromMemberId === memberId)
    .map((transfer) => summary.memberNames[transfer.toMemberId] ?? '');
  const incoming = summary.settlement
    .filter((transfer) => transfer.toMemberId === memberId)
    .map((transfer) => summary.memberNames[transfer.fromMemberId] ?? '');

  const parts: string[] = [];
  if (outgoing.length > 0) parts.push(`Pagas a ${joinNames(outgoing)}`);
  if (incoming.length > 0) {
    parts.push(
      incoming.length === 1
        ? `${joinNames(incoming)} te debe`
        : `${joinNames(incoming)} te deben`,
    );
  }
  return parts.join(' · ') || 'Sin transferencias pendientes';
}
