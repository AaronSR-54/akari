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
import { Avatar, Badge, Card, Icon, Skeleton, cn } from '@akari/ui';
import { useGroupsOverview, useSettings } from '../hooks';
import { useCarousel } from '../hooks/layout/use-carousel';
import { currentUserName } from '../lib/current-user';
import { initialsFromName } from '../lib/profile';
import { CarouselDots } from './carousel-dots';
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

function joinNames(names: string[]): string {
  const unique = [...new Set(names.filter(Boolean))];
  if (unique.length === 0) return 'los demás miembros';
  if (unique.length === 1) return unique[0]!;
  return `${unique.slice(0, -1).join(', ')} y ${unique.at(-1)}`;
}

function counterpartSummary({ summary, view, position, memberId }: GroupRow): string {
  if (!memberId || !position) return 'Sin tu parte';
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

function GlobalTotal({
  label,
  amountMinor,
  currency,
  kind,
}: {
  label: string;
  amountMinor: number;
  currency: string;
  kind: 'incoming' | 'outgoing';
}) {
  const hasAmount = amountMinor > 0;
  return (
    <div className="flex min-w-0 flex-col gap-0.5 rounded-lg bg-surface-sunken px-3 py-2">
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
      <p
        className={cn(
          'truncate font-tabular text-ui-20-bold',
          hasAmount ? 'text-text-primary' : 'text-text-disabled',
        )}
      >
        {hasAmount ? formatMinor(amountMinor, currency) : '—'}
      </p>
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
  const singleCurrency = entries.length === 1;

  return (
    <div className="flex flex-col gap-2 px-6 py-3 max-sm:px-4">
      {entries.map(([currency, value]) => (
        <div key={currency} className="flex flex-col gap-1.5">
          {singleCurrency ? null : (
            <p className="text-ui-9-strong uppercase tracking-overline text-text-secondary">
              {currency}
            </p>
          )}
          <div className="grid grid-cols-2 gap-2.5">
            <GlobalTotal
              label={singleCurrency ? 'Debes en total' : 'Debes'}
              amountMinor={value.outgoingMinor}
              currency={currency}
              kind="outgoing"
            />
            <GlobalTotal
              label={singleCurrency ? 'Te deben en total' : 'Te deben'}
              amountMinor={value.incomingMinor}
              currency={currency}
              kind="incoming"
            />
          </div>
        </div>
      ))}
    </div>
  );
}

function DirectionAmount({
  label,
  kind,
  amountMinor,
  currency,
}: {
  label: string;
  kind: 'incoming' | 'outgoing';
  amountMinor: number;
  currency: string;
}) {
  const hasAmount = amountMinor > 0;
  return (
    <div
      className={cn(
        'flex min-w-0 flex-col gap-0.5 rounded-lg px-3 py-2',
        kind === 'incoming' ? 'bg-status-positive-soft' : 'bg-status-warning-soft',
      )}
    >
      <p
        className={cn(
          'text-ui-9-strong uppercase tracking-overline',
          kind === 'incoming' ? 'text-status-positive-text' : 'text-status-warning-text',
        )}
      >
        {label}
      </p>
      <p
        className={cn(
          'truncate font-tabular text-ui-16-bold',
          hasAmount ? 'text-text-primary' : 'text-text-disabled',
        )}
      >
        {hasAmount ? formatMinor(amountMinor, currency) : '—'}
      </p>
    </div>
  );
}

function GroupTile(row: GroupRow) {
  const { summary, position, memberId } = row;
  const { group } = summary;
  const outgoing = position?.outgoingMinor ?? 0;
  const incoming = position?.incomingMinor ?? 0;

  return (
    <Link
      href={`/grupos/${group.id}`}
      className="flex flex-col gap-3 rounded-lg bg-surface-default px-4 py-3.5 transition-colors duration-fast hover:bg-surface-sunken focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-focus-ring"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-ui-12-strong text-text-primary">{group.name}</p>
          <p className="truncate text-ui-10 text-text-secondary">
            {group.members.length} {group.members.length === 1 ? 'miembro' : 'miembros'} ·{' '}
            {group.currency}
          </p>
        </div>
        <MemberStack group={group} currentMemberId={memberId} />
      </div>
      <div className="grid grid-cols-2 gap-2.5">
        <DirectionAmount
          label="Debes"
          kind="outgoing"
          amountMinor={outgoing}
          currency={group.currency}
        />
        <DirectionAmount
          label="Te deben"
          kind="incoming"
          amountMinor={incoming}
          currency={group.currency}
        />
      </div>
      <p className="truncate text-ui-10 text-text-secondary">{counterpartSummary(row)}</p>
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
      const member = resolveCurrentMember(summary.group, memberName);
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
  const { ref, index, goTo, onScroll, onKeyDown } = useCarousel(visibleRows.length);

  return (
    <Card padding="none" className={cn('relative py-5', className)} data-panel="groups">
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
          <div
            ref={ref}
            role="group"
            aria-label="Grupos pendientes"
            tabIndex={0}
            onScroll={onScroll}
            onKeyDown={onKeyDown}
            className="no-scrollbar flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain pb-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring lg:cursor-grab"
          >
            {visibleRows.map((row) => (
              <div
                key={row.summary.group.id}
                className="w-full shrink-0 snap-start px-4"
              >
                <div className="rounded-xl bg-surface-sunken p-2.5">
                  <GroupTile {...row} />
                </div>
              </div>
            ))}
          </div>
          <CarouselDots
            count={visibleRows.length}
            index={index}
            onSelect={goTo}
            label="Páginas de grupos"
            className="absolute bottom-2 left-1/2 -translate-x-1/2"
          />
        </>
      )}
    </Card>
  );
}
