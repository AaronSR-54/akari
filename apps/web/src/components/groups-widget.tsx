'use client';

import Link from 'next/link';
import { Badge, Card, Icon, Skeleton, cn } from '@akari/ui';
import { useGroupsOverview, useSettings } from '../hooks';
import { useCarousel } from '../hooks/layout/use-carousel';
import { currentUserName } from '../lib/current-user';
import { CarouselDots } from './carousel-dots';
import {
  GroupTile,
  GroupTotals,
  groupSummaryRows,
  sortGroupRows,
} from './group-summary';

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

  const rows = summaries ? groupSummaryRows(summaries, memberName) : [];
  const pendingRows = rows.filter((row) => row.view.kind !== 'settled');
  const visibleRows = sortGroupRows(pendingRows).slice(0, limit);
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
          <GroupTotals rows={rows} className="px-6 py-3 max-sm:px-4" />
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
                  <GroupTile row={row} />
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
