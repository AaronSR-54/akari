'use client';

import Link from 'next/link';
import { useRef, useState, type ReactNode } from 'react';
import {
  frequencyLabel,
  installmentProgress,
  installmentStatus,
  nextInstallment,
  type InstallmentPlan,
  type Recurrence,
} from '@akari/domain';
import { Amount, Badge, Card, DateTile, IconCalendar, IconList, IconRepeat, ProgressInline, cn } from '@akari/ui';
import { CarouselDots } from './carousel-dots';
import { UpcomingCalendar } from './upcoming-calendar';
import { appTodayKey } from '../lib/clock';
import { parseDateOnly } from '../lib/format';
import { useCarousel } from '../hooks/layout/use-carousel';
import { useFitCount } from '../hooks/layout/use-fit-count';
import { useMinWidth } from '../hooks/layout/use-min-width';
import {
  buildUpcomingEntries,
  nextProgressMode,
  planProgressLabel,
  upcomingCountLabel,
  type ProgressMode,
  type UpcomingEntry,
} from '../lib/upcoming';

/** Alto de una fila (ficha de 44 px con dos pisos de 24 px) y su separación. */
const FITTED_ROW_HEIGHT = 76;
/** Pagos completos por página del carrusel móvil. */
const MOBILE_PAGE_SIZE = 2;
/** Pagos completos por página del panel del resumen en escritorio. */
const DASHBOARD_DESKTOP_PAGE_SIZE = 4;

function PlanRow({ plan }: { plan: InstallmentPlan }) {
  const [mode, setMode] = useState<ProgressMode>('fraction');
  const progress = installmentProgress(plan);
  const today = appTodayKey();
  const status = installmentStatus(plan, parseDateOnly(today));
  const next = nextInstallment(plan);
  if (!next) return null;

  const label = planProgressLabel(plan, mode);
  const overdue = next.dueDate < today;

  return (
    <div className="group relative -mx-3 rounded-lg transition-colors duration-fast hover:bg-surface-sunken">
      <Link
        href={`/cuotas/${plan.id}`}
        data-installment-plan={plan.id}
        aria-label={`Ver detalle de ${plan.concept}`}
        className="absolute inset-0 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-focus-ring"
      >
        <span className="sr-only">{plan.concept}</span>
      </Link>
      <div className="flex items-center gap-3 px-3 py-2.5">
        <DateTile date={next.dueDate} />
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <div className="flex h-6 items-center gap-2">
            <span className="truncate text-ui-12-strong text-text-primary">{plan.concept}</span>
            {overdue ? <Badge tone="negative">Atrasado</Badge> : null}
          </div>
          <div className="flex h-6 items-center">
            <ProgressInline
              paid={progress.paid}
              total={progress.total}
              percent={progress.percent}
              status={status}
              label={plan.concept}
              variant="pill"
              value={
                <button
                  type="button"
                  onClick={() => setMode((current) => nextProgressMode(current))}
                  aria-label={`Progreso de ${plan.concept}: ${label}. Pulsa para cambiar el detalle.`}
                  className="relative z-10 inline-flex h-6 cursor-pointer items-center text-ui-10-strong text-text-secondary transition-colors duration-fast hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                >
                  {label}
                </button>
              }
            />
          </div>
        </div>
        <Amount
          minor={next.amountMinor}
          currency={plan.currency}
          className="shrink-0 text-ui-16-bold text-text-primary"
        />
      </div>
    </div>
  );
}

function RecurrenceRow({ recurrence }: { recurrence: Recurrence }) {
  const overdue = recurrence.nextDate < appTodayKey();
  return (
    <div className="group relative -mx-3 rounded-lg transition-colors duration-fast hover:bg-surface-sunken">
      <Link
        href={`/recurrentes/${recurrence.id}`}
        data-recurrence={recurrence.id}
        aria-label={`Ver detalle de ${recurrence.concept}`}
        className="absolute inset-0 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-focus-ring"
      >
        <span className="sr-only">{recurrence.concept}</span>
      </Link>
      <div className="flex items-center gap-3 px-3 py-2.5">
        <DateTile date={recurrence.nextDate} />
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <div className="flex h-6 items-center gap-2">
            <span className="truncate text-ui-12-strong text-text-primary">
              {recurrence.concept}
            </span>
            {overdue ? <Badge tone="negative">Atrasado</Badge> : null}
          </div>
          <div className="flex h-6 items-center">
            <span className="inline-flex h-6 shrink-0 items-center gap-1.5 rounded-full bg-surface-sunken px-2 text-ui-10-strong text-text-secondary transition-colors duration-fast group-hover:bg-surface-raised">
              <IconRepeat size={16} />
              {frequencyLabel(recurrence.frequency)}
            </span>
          </div>
        </div>
        <Amount
          minor={recurrence.amountMinor}
          currency={recurrence.currency}
          className="shrink-0 text-ui-16-bold text-text-primary"
        />
      </div>
    </div>
  );
}

export function UpcomingInstallments({
  plans,
  recurrences = [],
  action,
  emptyMessage,
  limit,
  mobileLimit,
  fitToHeight = false,
  hideEmptyOnMobile = false,
  title = 'Próximas cuotas',
  fill = true,
  showCalendar = false,
}: {
  plans: InstallmentPlan[];
  recurrences?: Recurrence[];
  action?: ReactNode;
  emptyMessage?: string;
  /** Número máximo de pagos a listar en cualquier ancho; el resto queda en `/pagos`. */
  limit?: number;
  /** Número máximo de pagos a listar en móvil, recorribles en carrusel. */
  mobileLimit?: number;
  /** Limita las páginas del resumen a las filas completas del alto disponible. */
  fitToHeight?: boolean;
  /** Sin pagos, no renderiza el bloque en móvil; en escritorio queda el vacío compacto. */
  hideEmptyOnMobile?: boolean;
  title?: string;
  /** Ocupa el alto de su columna. */
  fill?: boolean;
  /** Añade el selector «Lista / Calendario» con el mes y el detalle lateral. */
  showCalendar?: boolean;
}) {
  const [view, setView] = useState<'list' | 'calendar'>('list');
  const isDesktop = useMinWidth('(min-width: 1024px)');
  const listRef = useRef<HTMLDivElement>(null);
  const fitted = useFitCount(listRef, FITTED_ROW_HEIGHT);
  const today = appTodayKey();
  const { entries, totalActive, hasRecurrences } = buildUpcomingEntries(
    plans,
    recurrences,
    today,
  );
  const total = totalActive;
  if (total === 0 && !emptyMessage) return null;

  const base = limit ? Math.min(limit, total) : total;
  const mobileCap = mobileLimit ? Math.min(mobileLimit, base) : base;
  const cap = isDesktop ? base : mobileCap;
  const listed = entries.slice(0, cap);
  // El panel del resumen muestra cuatro pagos por página en escritorio y ajusta
  // su alto a esas cuatro filas; el resto de usos se adaptan al alto disponible.
  const pageSize = isDesktop
    ? fitToHeight
      ? DASHBOARD_DESKTOP_PAGE_SIZE
      : Math.max(fitted, 1)
    : MOBILE_PAGE_SIZE;
  const pages: UpcomingEntry[][] = [];
  for (let offset = 0; offset < listed.length; offset += pageSize) {
    pages.push(listed.slice(offset, offset + pageSize));
  }
  const { index, goTo, onScroll, onKeyDown } = useCarousel(pages.length, listRef);

  const empty = total === 0;
  const hiddenOnMobile = empty && hideEmptyOnMobile;
  const countLabel = upcomingCountLabel(
    totalActive,
    listed.length,
    hasRecurrences,
    limit !== undefined,
  );

  return (
    <section
      aria-labelledby="proximas-cuotas"
      className={cn(
        'w-full',
        fill && 'h-full',
        hiddenOnMobile && 'hidden md:block',
        showCalendar && 'lg:min-h-installments-panel',
      )}
    >
      <Card
        padding="none"
        className={cn('flex flex-col py-6', fill && 'h-full')}
        data-panel="installments"
      >
        <div className="flex min-h-6 flex-wrap items-center gap-x-3 gap-y-2 px-6">
          <h2 id="proximas-cuotas" className="text-ui-13-strong text-text-primary">
            {title}
          </h2>
          <div className="ml-auto flex flex-wrap items-center justify-end gap-3">
            {showCalendar ? null : (
              <span className="hidden text-ui-11 text-text-secondary sm:inline">{countLabel}</span>
            )}
            {!empty && showCalendar ? (
              <button
                type="button"
                onClick={() => setView((current) => (current === 'list' ? 'calendar' : 'list'))}
                aria-label={
                  view === 'list'
                    ? 'Ver calendario de próximos pagos'
                    : 'Ver lista de próximos pagos'
                }
                className="inline-flex h-6 items-center gap-1 rounded-md px-1.5 text-ui-10 text-text-secondary transition-colors duration-fast hover:bg-surface-sunken hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              >
                {view === 'list' ? <IconCalendar size={16} /> : <IconList size={16} />}
                <span>{view === 'list' ? 'Calendario' : 'Lista'}</span>
              </button>
            ) : null}
            {action}
          </div>
        </div>
        {empty ? (
          <div className="flex flex-1 flex-col items-start justify-center gap-2 px-6 pt-4">
            <p className="text-ui-11 text-text-secondary">{emptyMessage}</p>
          </div>
        ) : showCalendar && view === 'calendar' ? (
          <UpcomingCalendar plans={plans} recurrences={recurrences} today={today} />
        ) : (
          <div className={cn('flex flex-col pt-4', fitToHeight && 'min-h-0 flex-1')}>
            <div
              ref={listRef}
              role="group"
              aria-label="Próximos pagos en carrusel"
              tabIndex={0}
              onScroll={onScroll}
              onKeyDown={onKeyDown}
              className={cn(
                'no-scrollbar flex snap-x snap-mandatory gap-2 overflow-x-auto overscroll-x-contain pb-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring lg:cursor-grab',
                'lg:gap-6 lg:pb-0',
                fitToHeight && 'lg:min-h-0 lg:flex-1',
              )}
            >
              {pages.map((page, pageIndex) => (
                <div
                  key={pageIndex}
                  className={cn(
                    'flex w-full shrink-0 snap-start flex-col gap-1 px-6',
                    fitToHeight && 'lg:justify-between',
                  )}
                >
                  {page.map((entry) =>
                    entry.kind === 'plan' ? (
                      <PlanRow key={entry.key} plan={entry.plan} />
                    ) : (
                      <RecurrenceRow key={entry.key} recurrence={entry.recurrence} />
                    ),
                  )}
                </div>
              ))}
            </div>
            <CarouselDots
              count={pages.length}
              index={index}
              onSelect={goTo}
              label="Próximos pagos"
              className="mt-2"
            />
          </div>
        )}
      </Card>
    </section>
  );
}
