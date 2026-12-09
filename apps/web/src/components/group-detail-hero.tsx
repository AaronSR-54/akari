'use client';

import type { ReactNode } from 'react';
import { Badge, Card } from '@akari/ui';
import {
  GroupPositionBlock,
  MemberStack,
  groupPositionBadgeTone,
  type GroupSummaryRow,
} from './group-summary';

export function GroupDetailHero({
  row,
  action,
}: {
  row: GroupSummaryRow;
  action?: ReactNode;
}) {
  const { summary, view, memberId } = row;
  const { group } = summary;
  const memberCount = group.members.length;
  const showsBadge = view.kind === 'others' || view.kind === 'unresolved';
  const detail =
    view.kind === 'settled' ? 'Grupo al día' : (view.detail ?? 'Sin transferencias pendientes');

  return (
    <Card padding="md" className="flex flex-col gap-4" data-panel="group-hero">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <MemberStack group={group} currentMemberId={memberId} size="detail" />
          <div className="min-w-0">
            <p className="text-ui-12-strong text-text-primary">
              {memberCount} {memberCount === 1 ? 'miembro' : 'miembros'} · {group.currency}
            </p>
            <p className="truncate text-ui-10 text-text-secondary">{detail}</p>
          </div>
        </div>
        <div className="flex items-center gap-2 max-sm:w-full">
          {showsBadge ? (
            <Badge tone={groupPositionBadgeTone(view.kind)}>{view.label}</Badge>
          ) : null}
          {action}
        </div>
      </div>
      <GroupPositionBlock row={row} size="detail" />
    </Card>
  );
}
