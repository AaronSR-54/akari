'use client';

import Link from 'next/link';
import { useRef, useState, type ReactNode } from 'react';
import {
  formatMinor,
  frequencyLabel,
  installmentProgress,
  installmentStatus,
  nextInstallment,
  type InstallmentPlan,
  type Recurrence,
} from '@akari/domain';
import { Badge, Card, ProgressInstallments, SectionHeader, cn } from '@akari/ui';
import { CarouselDots } from './carousel-dots';
import { appTodayKey } from '../lib/clock';
import { formatLongDate, parseDateOnly } from '../lib/format';
import { useCarousel } from '../lib/use-carousel';
import { useFitCount } from '../lib/use-fit-count';
import { useMinWidth } from '../lib/use-min-width';

const FITTED_ROW_HEIGHT = 92;
/** Pagos completos por página del carrusel móvil. */
const MOBILE_PAGE_SIZE = 2;
/** Pagos completos por página del panel del resumen en escritorio. */
const DASHBOARD_DESKTOP_PAGE_SIZE = 3;

type ProgressMode = 'fraction' | 'remaining' | 'amount';

function planProgressLabel(plan: InstallmentPlan, mode: ProgressMode): string {
  const progress = installmentProgress(plan);
  if (mode === 'remaining') {
    const remaining = progress.total - progress.paid;
    return remaining === 1 ? 'Queda 1 cuota' : `Quedan ${remaining} cuotas`;
  }
  if (mode === 'amount') {
    return `${formatMinor(progress.paidAmountMinor, plan.currency)} de ${formatMinor(plan.totalMinor, plan.currency)}`;
  }
  return `${progress.paid} de ${progress.total}`;
}

function nextProgressMode(mode: ProgressMode): ProgressMode {
  if (mode === 'fraction') return 'remaining';
  if (mode === 'remaining') return 'amount';
  return 'fraction';
}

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
    <div className="relative -mx-3 rounded-lg transition-colors duration-fast hover:bg-surface-sunken">
      <Link
        href={`/cuotas/${plan.id}`}
        data-installment-plan={plan.id}
        aria-label={`Ver detalle de ${plan.concept}`}
        className="flex flex-col gap-2.5 px-3 py-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-focus-ring"
      >
        <ProgressInstallments
          paid={progress.paid}
          total={progress.total}
          label={plan.concept}
          status={status}
          percent={progress.percent}
          showStatus={false}
          foot={null}
          value={<span className="invisible">{label}</span>}
        />
        <div className="flex items-center justify-between gap-2">
          <p className="text-ui-10 text-text-secondary">
            {next
              ? `Próxima: ${formatMinor(next.amountMinor, plan.currency)} · ${formatLongDate(next.dueDate)}`
              : 'Todas las cuotas registradas'}
          </p>
          {overdue ? <Badge tone="negative">Atrasado</Badge> : null}
        </div>
      </Link>
      <button
        type="button"
        onClick={() => setMode((current) => nextProgressMode(current))}
        aria-label={`Progreso de ${plan.concept}: ${label}. Pulsa para cambiar el detalle.`}
        className="absolute right-3 top-3 z-10 cursor-pointer rounded-sm text-ui-12-strong text-text-secondary transition-colors duration-fast hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
      >
        {label}
      </button>
    </div>
  );
}

function RecurrenceRow({ recurrence }: { recurrence: Recurrence }) {
  const overdue = recurrence.nextDate < appTodayKey();
  return (
    <Link
      href={`/recurrentes/${recurrence.id}`}
      data-recurrence={recurrence.id}
      aria-label={`Ver detalle de ${recurrence.concept}`}
      className="-mx-3 flex flex-col gap-2 rounded-lg px-3 py-3 transition-colors duration-fast hover:bg-surface-sunken focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-focus-ring"
    >
      <div className="flex items-center justify-between gap-3">
        <span className="truncate text-ui-12-strong text-text-primary">{recurrence.concept}</span>
        <span className="shrink-0 text-ui-11 text-text-secondary">
          {frequencyLabel(recurrence.frequency)}
        </span>
      </div>
      <div className="flex items-center justify-between gap-2">
        <p className="text-ui-10 text-text-secondary">
          Próxima: {formatMinor(recurrence.amountMinor, recurrence.currency)} ·{' '}
          {formatLongDate(recurrence.nextDate)}
        </p>
        {overdue ? <Badge tone="negative">Atrasado</Badge> : null}
      </div>
    </Link>
  );
}

type Entry =
  | {
      kind: 'plan';
      key: string;
      concept: string;
      date: string;
      overdue: boolean;
      plan: InstallmentPlan;
    }
  | {
      kind: 'recurrence';
      key: string;
      concept: string;
      date: string;
      overdue: boolean;
      recurrence: Recurrence;
    };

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
}) {
  const isDesktop = useMinWidth('(min-width: 1024px)');
  const listRef = useRef<HTMLDivElement>(null);
  const fitted = useFitCount(listRef, FITTED_ROW_HEIGHT);
  const today = appTodayKey();

  const activePlans = plans.filter((plan) => !plan.finishedAt && nextInstallment(plan));
  const activeRecurrences = recurrences.filter(
    (recurrence) => recurrence.type === 'expense' && !recurrence.paused,
  );
  const entries: Entry[] = [
    ...activePlans.map((plan) => {
      const next = nextInstallment(plan)!;
      return {
        kind: 'plan' as const,
        key: `plan-${plan.id}`,
        concept: plan.concept,
        date: next.dueDate,
        overdue: next.dueDate < today,
        plan,
      };
    }),
    ...activeRecurrences.map((recurrence) => ({
      kind: 'recurrence' as const,
      key: `recurrence-${recurrence.id}`,
      concept: recurrence.concept,
      date: recurrence.nextDate,
      overdue: recurrence.nextDate < today,
      recurrence,
    })),
  ].sort(
    (a, b) =>
      Number(b.overdue) - Number(a.overdue) ||
      a.date.localeCompare(b.date) ||
      a.concept.localeCompare(b.concept, 'es') ||
      a.key.localeCompare(b.key),
  );

  const total = entries.length;
  if (total === 0 && !emptyMessage) return null;

  const base = limit ? Math.min(limit, total) : total;
  const mobileCap = mobileLimit ? Math.min(mobileLimit, base) : base;
  const cap = isDesktop ? base : mobileCap;
  const listed = entries.slice(0, cap);
  // El panel del resumen muestra tres pagos por página en escritorio y ajusta
  // su alto a esas tres filas; el resto de usos se adaptan al alto disponible.
  const pageSize = isDesktop
    ? fitToHeight
      ? DASHBOARD_DESKTOP_PAGE_SIZE
      : Math.max(fitted, 1)
    : MOBILE_PAGE_SIZE;
  const pages: Entry[][] = [];
  for (let offset = 0; offset < listed.length; offset += pageSize) {
    pages.push(listed.slice(offset, offset + pageSize));
  }
  const { index, goTo, onScroll, onKeyDown } = useCarousel(pages.length, listRef);

  const empty = total === 0;
  const hiddenOnMobile = empty && hideEmptyOnMobile;
  const countLabel = (() => {
    const many = limit !== undefined && total > listed.length;
    const noun = activeRecurrences.length > 0 ? 'pago' : 'plan';
    const plural = activeRecurrences.length > 0 ? 'pagos' : 'planes';
    if (many) return `${listed.length} de ${total} ${plural} activos`;
    if (total === 0) return `0 ${plural} activos`;
    return total === 1 ? `1 ${noun} activo` : `${total} ${plural} activos`;
  })();

  return (
    <section
      aria-labelledby="proximas-cuotas"
      className={cn('w-full', fill && 'h-full', hiddenOnMobile && 'hidden md:block')}
    >
      <Card
        padding="none"
        className={cn('flex flex-col py-6', fill && 'h-full')}
        data-panel="installments"
      >
        <div className="px-6">
          <SectionHeader
            id="proximas-cuotas"
            title={title}
            action={
              <div className="flex flex-wrap items-center justify-end gap-3">
                <span className="text-ui-11 text-text-secondary">{countLabel}</span>
                {action}
              </div>
            }
          />
        </div>
        {empty ? (
          <div className="flex flex-1 flex-col items-start justify-center gap-2 px-6 pt-4">
            <p className="text-ui-11 text-text-secondary">{emptyMessage}</p>
          </div>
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
                    'flex w-full shrink-0 snap-start flex-col gap-2 lg:gap-1',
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
