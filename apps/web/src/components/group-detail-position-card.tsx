'use client';

import type { ReactNode } from 'react';
import { formatMinor } from '@akari/domain';
import { Badge, Card } from '@akari/ui';
import {
  GroupDirections,
  MemberStack,
  counterpartSummary,
  groupPositionBadgeTone,
  type GroupSummaryRow,
} from './group-summary';

export function GroupDetailPositionCard({
  row,
  action,
  expenseTotalMinor,
  expenseCount,
}: {
  row: GroupSummaryRow;
  action?: ReactNode;
  expenseTotalMinor: number;
  expenseCount: number;
}) {
  const { summary, view, memberId } = row;
  const { group } = summary;
  const memberCount = group.members.length;
  const showsBadge = view.kind !== 'settled';
  const detail =
    view.kind === 'settled' ? 'Grupo al día' : (view.detail ?? 'Sin transferencias pendientes');
  const amount = view.kind === 'settled' ? '—' : formatMinor(view.amountMinor, group.currency);

  return (
    <Card padding="md" className="flex flex-col gap-4" data-panel="group-position">
      <div className="flex items-center justify-between gap-2">
        <p className="text-ui-10-strong uppercase tracking-overline text-text-secondary">
          Tu posición
        </p>
        {showsBadge ? (
          <Badge tone={groupPositionBadgeTone(view.kind)}>{view.label}</Badge>
        ) : null}
      </div>
      <div className="flex flex-col gap-1">
        <p className="font-tabular text-ui-40-bold text-text-primary">{amount}</p>
        <p className="text-ui-11 text-text-secondary">{detail}</p>
      </div>
      <div className="flex items-center gap-3">
        <MemberStack group={group} currentMemberId={memberId} size="page" />
        <p className="min-w-0 truncate text-ui-11-strong text-text-primary">
          {memberCount} {memberCount === 1 ? 'miembro' : 'miembros'} · {group.currency}
        </p>
      </div>
      <p className="text-ui-11 text-text-secondary">
        {expenseCount === 0 ? (
          'Sin gastos todavía'
        ) : (
          <>
            <span className="font-tabular text-text-primary">
              {formatMinor(expenseTotalMinor, group.currency)}
            </span>{' '}
            en {expenseCount} {expenseCount === 1 ? 'gasto' : 'gastos'}
          </>
        )}
      </p>
      {view.kind !== 'settled' ? (
        <p className="text-ui-11 text-text-secondary">{counterpartSummary(row)}</p>
      ) : null}
      <GroupDirections row={row} size="page" />
      {action}
    </Card>
  );
}
