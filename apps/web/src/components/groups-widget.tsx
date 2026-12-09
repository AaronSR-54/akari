'use client';

import Link from 'next/link';
import {
  findMemberByName,
  formatMinor,
  memberSettlementPosition,
  type Group,
  type GroupSummary,
  type MemberSettlementPosition,
} from '@akari/domain';
import { Avatar, Badge, Card, Icon, Skeleton, cn } from '@akari/ui';
import { useGroupsOverview, useSettings } from '../hooks';
import { currentUserName } from '../lib/current-user';
import { initialsFromName } from '../lib/profile';
import {
  groupPositionView,
  type GroupPositionKind,
  type GroupPositionView,
} from '../lib/group-position';

type GroupRow = {
  summary: GroupSummary;
  view: GroupPositionView;
  position: MemberSettlementPosition | null;
  memberId: string | null;
};

type CurrencyTotals = { incomingMinor: number; outgoingMinor: number };

const positionPriority: Record<GroupPositionKind, number> = {
  owes: 0,
  owed: 1,
  others: 2,
  unresolved: 3,
  settled: 4,
};

const positionBadgeTone = {
  owes: 'warning',
  owed: 'positive',
  others: 'neutral',
  unresolved: 'warning',
  settled: 'positive',
} as const;

const positionBadgeLabel: Record<GroupPositionKind, string> = {
  owes: 'Debes',
  owed: 'Te deben',
  others: 'Entre otros',
  unresolved: 'Pendiente',
  settled: 'Saldado',
};

function joinNames(names: string[]): string {
  const unique = [...new Set(names.filter(Boolean))];
  if (unique.length === 0) return 'los demás miembros';
  if (unique.length === 1) return unique[0]!;
  return `${unique.slice(0, -1).join(', ')} y ${unique.at(-1)}`;
}

function counterpartLabel(row: GroupRow): string {
  const { summary, view, memberId } = row;
  if (!memberId) return 'Sin tu parte';
  const outgoing = summary.settlement
    .filter((transfer) => transfer.fromMemberId === memberId)
    .map((transfer) => summary.memberNames[transfer.toMemberId] ?? '');
  const incoming = summary.settlement
    .filter((transfer) => transfer.toMemberId === memberId)
    .map((transfer) => summary.memberNames[transfer.fromMemberId] ?? '');

  if (view.kind === 'owes' && outgoing.length > 0) {
    return `Tú pagas a ${joinNames(outgoing)}`;
  }
  if (view.kind === 'owed' && incoming.length > 0) {
    return incoming.length === 1
      ? `${joinNames(incoming)} te paga`
      : `${joinNames(incoming)} te deben`;
  }
  return 'Sin tu parte';
}

function MemberStack({ group, currentMemberId }: { group: Group; currentMemberId: string | null }) {
  const shown = group.members.slice(0, 3);
  const extra = group.members.length - shown.length;

  return (
    <span aria-hidden="true" className="flex shrink-0 items-center -space-x-2">
      {shown.map((member) => (
        <Avatar
          key={member.id}
          initials={initialsFromName(member.name)}
          size="xs"
          tone={member.id === currentMemberId ? 'strong' : 'soft'}
          className="ring-2 ring-surface-default"
        />
      ))}
      {extra > 0 ? (
        <span className="inline-flex h-avatar-xs w-avatar-xs items-center justify-center rounded-full bg-surface-sunken text-ui-9-strong text-text-secondary ring-2 ring-surface-default">
          +{extra}
        </span>
      ) : null}
    </span>
  );
}

function Total({
  label,
  amount,
  kind,
}: {
  label: string;
  amount: string;
  kind: 'incoming' | 'outgoing';
}) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5">
      <p className="flex items-center gap-1.5 text-ui-10 text-text-secondary">
        <span
          aria-hidden="true"
          className={cn(
            'h-1.5 w-1.5 shrink-0 rounded-full',
            kind === 'incoming' ? 'bg-status-positive' : 'bg-status-warning',
          )}
        />
        {label}
      </p>
      <p className="truncate font-tabular text-ui-20-bold text-text-primary">{amount}</p>
    </div>
  );
}

function GroupTotals({ rows }: { rows: GroupRow[] }) {
  const totals = new Map<string, CurrencyTotals>();
  for (const row of rows) {
    if (!row.position) continue;
    const currency = row.summary.group.currency;
    const current = totals.get(currency) ?? { incomingMinor: 0, outgoingMinor: 0 };
    current.incomingMinor += row.position.incomingMinor;
    current.outgoingMinor += row.position.outgoingMinor;
    totals.set(currency, current);
  }
  const entries = [...totals.entries()].filter(
    ([, value]) => value.incomingMinor > 0 || value.outgoingMinor > 0,
  );
  if (entries.length === 0) return null;

  if (entries.length === 1) {
    const [currency, value] = entries[0]!;
    const both = value.incomingMinor > 0 && value.outgoingMinor > 0;
    return (
      <div
        className={cn(
          'mt-3 grid gap-4 border-y border-border-subtle bg-surface-sunken px-6 py-3.5 max-sm:px-4',
          both ? 'grid-cols-2' : 'grid-cols-1',
        )}
      >
        {value.outgoingMinor > 0 ? (
          <Total
            label="Debes"
            amount={formatMinor(value.outgoingMinor, currency)}
            kind="outgoing"
          />
        ) : null}
        {value.incomingMinor > 0 ? (
          <Total
            label="Te deben"
            amount={formatMinor(value.incomingMinor, currency)}
            kind="incoming"
          />
        ) : null}
      </div>
    );
  }

  return (
    <div className="mt-3 flex flex-col gap-1.5 border-y border-border-subtle bg-surface-sunken px-6 py-3.5 max-sm:px-4">
      {entries.map(([currency, value]) => (
        <p
          key={currency}
          className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 text-ui-10 text-text-secondary"
        >
          <span className="font-bold text-text-primary">{currency}</span>
          {value.outgoingMinor > 0 ? (
            <span>
              Debes{' '}
              <span className="font-tabular text-ui-11-strong text-text-primary">
                {formatMinor(value.outgoingMinor, currency)}
              </span>
            </span>
          ) : null}
          {value.incomingMinor > 0 ? (
            <span>
              Te deben{' '}
              <span className="font-tabular text-ui-11-strong text-text-primary">
                {formatMinor(value.incomingMinor, currency)}
              </span>
            </span>
          ) : null}
        </p>
      ))}
    </div>
  );
}

function GroupRowLink({ summary, view, position, memberId }: GroupRow) {
  const { group } = summary;
  return (
    <Link
      href={`/grupos/${group.id}`}
      className="flex items-center gap-3 px-6 py-3.5 transition-colors duration-fast hover:bg-surface-sunken focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-focus-ring max-sm:px-4"
    >
      <MemberStack group={group} currentMemberId={memberId} />
      <div className="min-w-0 flex-1">
        <p className="truncate text-ui-12-strong text-text-primary">{group.name}</p>
        <p className="truncate text-ui-10 text-text-secondary">
          {counterpartLabel({ summary, view, position, memberId })}
        </p>
        <p className="truncate text-ui-10 text-text-secondary">
          {group.members.length} {group.members.length === 1 ? 'miembro' : 'miembros'} ·{' '}
          {group.currency}
        </p>
      </div>
      <div className="flex shrink-0 flex-col items-end gap-1">
        <Badge tone={positionBadgeTone[view.kind]}>{positionBadgeLabel[view.kind]}</Badge>
        <span className="font-tabular text-ui-12-strong text-text-primary">
          {formatMinor(view.amountMinor, group.currency)}
        </span>
      </div>
    </Link>
  );
}

export function GroupsWidget({
  limit = 3,
  className,
}: {
  /** Número de grupos visibles antes de recurrir a «Ver todos». */
  limit?: number;
  className?: string;
}) {
  const summaries = useGroupsOverview();
  const settings = useSettings();
  const memberName = currentUserName(settings);

  const rows: GroupRow[] =
    summaries?.map((summary) => {
      const member = findMemberByName(summary.group, memberName);
      const position = member
        ? memberSettlementPosition(summary.settlement, member.id)
        : null;
      return {
        summary,
        view: groupPositionView({ position, pendingTotalMinor: summary.pendingTotalMinor }),
        position,
        memberId: member?.id ?? null,
      };
    }) ?? [];
  const pendingRows = rows.filter((row) => row.view.kind !== 'settled');
  const visibleRows = [...pendingRows]
    .sort(
      (a, b) =>
        positionPriority[a.view.kind] - positionPriority[b.view.kind] ||
        a.summary.group.name.localeCompare(b.summary.group.name, 'es'),
    )
    .slice(0, limit);

  return (
    <Card padding="none" className={cn('py-6', className)} data-panel="groups">
      <div className="flex items-center justify-between gap-3 px-6 max-sm:px-4">
        <div className="flex items-center gap-2">
          <h2 id="grupos-widget" className="text-ui-13-strong text-text-primary">
            Grupos
          </h2>
          {pendingRows.length > 0 ? <Badge tone="neutral">{pendingRows.length}</Badge> : null}
        </div>
        <Link
          href="/grupos"
          className="text-ui-11-strong text-accent-strong underline-offset-4 hover:underline"
        >
          Ver todos
        </Link>
      </div>

      {summaries === undefined ? (
        <div className="mt-4 px-6 max-sm:px-4">
          <Skeleton type="list" />
        </div>
      ) : summaries.length === 0 ? (
        <div className="mt-3 flex flex-col items-start gap-2 px-6 max-sm:px-4">
          <span
            aria-hidden="true"
            className="grid h-9 w-9 place-items-center rounded-full bg-surface-sunken text-text-secondary"
          >
            <Icon name="users" size={16} />
          </span>
          <p className="text-ui-11 text-text-secondary">
            Crea un grupo para repartir gastos con otras personas.
          </p>
          <Link
            href="/grupos"
            className="text-ui-11-strong text-accent-strong underline-offset-4 hover:underline"
          >
            Ir a grupos
          </Link>
        </div>
      ) : visibleRows.length === 0 ? (
        <div className="mt-3 flex items-center gap-2 px-6 text-ui-11 text-text-secondary max-sm:px-4">
          <span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full bg-status-positive" />
          Todo saldado. No tienes liquidaciones pendientes.
        </div>
      ) : (
        <>
          <GroupTotals rows={rows} />
          <div className="flex flex-col divide-y divide-border-subtle">
            {visibleRows.map((row) => (
              <GroupRowLink key={row.summary.group.id} {...row} />
            ))}
          </div>
        </>
      )}
    </Card>
  );
}
