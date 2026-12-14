'use client';

import Link from 'next/link';
import {
  formatMinor,
  memberSettlementPosition,
  resolveCurrentMember,
  type Group,
  type GroupSummary,
  type MemberSettlementPosition,
} from '@akari/domain';
import { Avatar, cn, type BadgeTone } from '@akari/ui';
import { initialsFromName } from '../lib/profile';
import {
  groupPositionView,
  type GroupPositionKind,
  type GroupPositionView,
} from '../lib/group-position';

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

type TileSize = 'compact' | 'page' | 'detail';

/** Lo que se debe pagar va primero; los saldados, al final. */
const positionPriority: Record<GroupPositionKind, number> = {
  owes: 0,
  owed: 1,
  others: 2,
  unresolved: 3,
  settled: 4,
};

const blockGap: Record<TileSize, string> = {
  compact: 'gap-3',
  page: 'gap-3.5',
  detail: 'gap-4',
};

const gridGap: Record<TileSize, string> = {
  compact: 'gap-2.5',
  page: 'gap-3',
  detail: 'gap-3',
};

const amountText: Record<TileSize, string> = {
  compact: 'text-ui-16-bold',
  page: 'text-ui-18-bold',
  detail: 'text-ui-24-bold',
};

const labelText: Record<TileSize, string> = {
  compact: 'text-ui-9-strong',
  page: 'text-ui-10-strong',
  detail: 'text-ui-10-strong',
};

const boxPadding: Record<TileSize, string> = {
  compact: 'px-3 py-2',
  page: 'px-3.5 py-2.5',
  detail: 'px-4 py-3',
};

const metaText: Record<TileSize, string> = {
  compact: 'text-ui-10',
  page: 'text-ui-11',
  detail: 'text-ui-11',
};

const avatarSize: Record<TileSize, 'xs' | 'sm' | 'md'> = {
  compact: 'xs',
  page: 'sm',
  detail: 'md',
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

export function counterpartSummary({ summary, view, position, memberId }: GroupSummaryRow): string {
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

export function MemberStack({
  group,
  currentMemberId,
  size = 'compact',
}: {
  group: Group;
  currentMemberId: string | null;
  size?: TileSize;
}) {
  const shown = group.members.slice(0, 3);
  const extra = group.members.length - shown.length;
  const currentSize = avatarSize[size];

  return (
    <span aria-hidden="true" className="flex shrink-0 items-center -space-x-2">
      {shown.map((member) => (
        <Avatar
          key={member.id}
          initials={initialsFromName(member.name)}
          size={currentSize}
          tone={member.id === currentMemberId ? 'strong' : 'soft'}
          className="ring-2 ring-surface-default"
        />
      ))}
      {extra > 0 ? (
        <span
          className={cn(
            'inline-flex items-center justify-center rounded-full bg-surface-sunken text-text-secondary ring-2 ring-surface-default',
            currentSize === 'md'
              ? 'h-10 w-10 text-ui-12-strong'
              : currentSize === 'sm'
                ? 'h-9 w-9 text-ui-11-strong'
                : 'h-avatar-xs w-avatar-xs text-ui-9-strong',
          )}
        >
          +{extra}
        </span>
      ) : null}
    </span>
  );
}

function DirectionAmount({
  label,
  kind,
  amountMinor,
  currency,
  size,
}: {
  label: string;
  kind: 'incoming' | 'outgoing';
  amountMinor: number;
  currency: string;
  size: TileSize;
}) {
  const hasAmount = amountMinor > 0;
  return (
    <div
      className={cn(
        'flex min-w-0 flex-col rounded-lg',
        size === 'compact' ? 'gap-0.5' : 'gap-1',
        boxPadding[size],
        hasAmount
          ? kind === 'incoming'
            ? 'bg-status-positive-soft'
            : 'bg-status-warning-soft'
          : 'bg-surface-sunken',
      )}
    >
      <p
        className={cn(
          'uppercase tracking-overline',
          labelText[size],
          hasAmount
            ? kind === 'incoming'
              ? 'text-status-positive-text'
              : 'text-status-warning-text'
            : 'text-text-secondary',
        )}
      >
        {label}
      </p>
      <p
        className={cn(
          'truncate font-tabular',
          amountText[size],
          hasAmount ? 'text-text-primary' : 'text-text-secondary',
        )}
      >
        {formatMinor(amountMinor, currency)}
      </p>
    </div>
  );
}

/** Marca sobria del grupo sin deuda, bajo las dos cajas a cero. */
export function SettledNote({ size }: { size: TileSize }) {
  return (
    <p className={cn('flex items-center gap-2', metaText[size])}>
      <span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full bg-status-positive" />
      <span
        className={cn(
          'text-status-positive-text',
          size === 'compact' ? 'text-ui-10-strong' : 'text-ui-11-strong',
        )}
      >
        Saldado
      </span>
      <span className="min-w-0 truncate text-text-secondary">Sin transferencias pendientes</span>
    </p>
  );
}

/** Cajas de dirección —«Debes» y «Te deben»— con el sentido sin deuda en cero. */
export function GroupDirections({
  row,
  size = 'compact',
  className,
}: {
  row: GroupSummaryRow;
  size?: TileSize;
  className?: string;
}) {
  const { summary, view, position } = row;
  const currency = summary.group.currency;
  const outgoing = position?.outgoingMinor ?? 0;
  const incoming = position?.incomingMinor ?? 0;

  // Sin perfil reconocido no hay dirección atribuible: manda la línea de
  // «Pendiente de liquidar» y las cajas sobran.
  if (view.kind === 'unresolved') return null;

  return (
    <div className={cn('grid grid-cols-2', gridGap[size], className)}>
      <DirectionAmount
        label="Debes"
        kind="outgoing"
        amountMinor={outgoing}
        currency={currency}
        size={size}
      />
      <DirectionAmount
        label="Te deben"
        kind="incoming"
        amountMinor={incoming}
        currency={currency}
        size={size}
      />
    </div>
  );
}

/** Direcciones y contraparte de la posición personal, sin el nombre del grupo. */
export function GroupPositionBlock({
  row,
  size = 'compact',
  className,
}: {
  row: GroupSummaryRow;
  size?: TileSize;
  className?: string;
}) {
  const { view } = row;

  if (view.kind === 'settled') {
    return (
      <div className={cn('flex flex-col', blockGap[size], className)}>
        <GroupDirections row={row} size={size} />
        <SettledNote size={size} />
      </div>
    );
  }

  return (
    <div className={cn('flex flex-col', blockGap[size], className)}>
      <GroupDirections row={row} size={size} />
      <p className={cn('truncate text-text-secondary', metaText[size])}>
        {counterpartSummary(row)}
      </p>
    </div>
  );
}

export function GroupTile({
  row,
  size = 'compact',
  titleAs: Title = 'p',
  className,
}: {
  row: GroupSummaryRow;
  size?: 'compact' | 'page';
  titleAs?: 'p' | 'h2' | 'h3';
  className?: string;
}) {
  const { summary, memberId } = row;
  const { group } = summary;

  return (
    <Link
      href={`/grupos/${group.id}`}
      className={cn(
        'flex h-full flex-col bg-surface-default transition-colors duration-fast hover:bg-surface-sunken focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-focus-ring',
        size === 'page' ? 'gap-3.5 rounded-xl px-4 py-4' : 'gap-3 rounded-lg px-4 py-3.5',
        className,
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <Title
            className={cn(
              'truncate text-text-primary',
              size === 'page' ? 'text-ui-14-strong' : 'text-ui-12-strong',
            )}
          >
            {group.name}
          </Title>
          <p
            className={cn(
              'truncate text-text-secondary',
              size === 'page' ? 'text-ui-11' : 'text-ui-10',
            )}
          >
            {group.members.length} {group.members.length === 1 ? 'miembro' : 'miembros'} ·{' '}
            {group.currency}
          </p>
        </div>
        <MemberStack group={group} currentMemberId={memberId} size={size} />
      </div>
      <GroupPositionBlock row={row} size={size} />
    </Link>
  );
}

function GlobalTotal({
  label,
  amountMinor,
  currency,
  kind,
  size,
}: {
  label: string;
  amountMinor: number;
  currency: string;
  kind: 'incoming' | 'outgoing';
  size: 'compact' | 'page';
}) {
  const hasAmount = amountMinor > 0;
  return (
    <div
      className={cn(
        'flex min-w-0 flex-col rounded-lg bg-surface-sunken',
        size === 'page' ? 'gap-1 px-4 py-3' : 'gap-0.5 px-3 py-2',
      )}
    >
      <p
        className={cn(
          'flex items-center gap-1.5 text-text-secondary',
          size === 'page' ? 'text-ui-11' : 'text-ui-10',
        )}
      >
        <span
          aria-hidden="true"
          className={cn(
            'h-1.5 w-1.5 shrink-0 rounded-full',
            kind === 'incoming' ? 'bg-status-positive' : 'bg-status-warning',
          )}
        />
        {label}
      </p>
      <p
        className={cn(
          'truncate font-tabular',
          size === 'page' ? 'text-ui-28-bold' : 'text-ui-20-bold',
          hasAmount ? 'text-text-primary' : 'text-text-secondary',
        )}
      >
        {formatMinor(amountMinor, currency)}
      </p>
    </div>
  );
}

export function GroupTotals({
  rows,
  size = 'compact',
  className,
  includeZero = false,
}: {
  rows: GroupSummaryRow[];
  size?: 'compact' | 'page';
  className?: string;
  includeZero?: boolean;
}) {
  const entries = sumGroupTotals(rows, { includeZero });
  if (entries.length === 0) return null;
  const singleCurrency = entries.length === 1;

  return (
    <div className={cn('flex flex-col', size === 'page' ? 'gap-3' : 'gap-2', className)}>
      {entries.map((entry) => (
        <div key={entry.currency} className="flex flex-col gap-1.5">
          {singleCurrency ? null : (
            <p className="text-ui-9-strong uppercase tracking-overline text-text-secondary">
              {entry.currency}
            </p>
          )}
          <div className={cn('grid grid-cols-2', size === 'page' ? 'gap-3' : 'gap-2.5')}>
            <GlobalTotal
              label={singleCurrency ? 'Debes en total' : 'Debes'}
              amountMinor={entry.outgoingMinor}
              currency={entry.currency}
              kind="outgoing"
              size={size}
            />
            <GlobalTotal
              label={singleCurrency ? 'Te deben en total' : 'Te deben'}
              amountMinor={entry.incomingMinor}
              currency={entry.currency}
              kind="incoming"
              size={size}
            />
          </div>
        </div>
      ))}
    </div>
  );
}
