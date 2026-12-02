'use client';

import Link from 'next/link';
import { useRef, type ReactNode } from 'react';
import {
  formatMinor,
  installmentProgress,
  installmentStatus,
  nextInstallment,
  type InstallmentPlan,
} from '@akari/domain';
import { Card, ProgressInstallments, SectionHeader, cn } from '@akari/ui';
import { CarouselDots } from './carousel-dots';
import { formatShortDate } from '../lib/format';
import { useCarousel } from '../lib/use-carousel';
import { useFitCount } from '../lib/use-fit-count';
import { useMinWidth } from '../lib/use-min-width';

const FITTED_ROW_HEIGHT = 92;
/** Cuotas completas por página del carrusel móvil. */
const MOBILE_PAGE_SIZE = 2;
/** Cuotas completas por página del panel del resumen en escritorio. */
const DASHBOARD_DESKTOP_PAGE_SIZE = 3;

export function UpcomingInstallments({
  plans,
  action,
  emptyMessage,
  limit,
  mobileLimit,
  fitToHeight = false,
  hideEmptyOnMobile = false,
}: {
  plans: InstallmentPlan[];
  action?: ReactNode;
  emptyMessage?: string;
  /** Número máximo de planes a listar en cualquier ancho; el resto queda en `/pagos`. */
  limit?: number;
  /** Número máximo de planes a listar en móvil, recorribles en carrusel. */
  mobileLimit?: number;
  /** Limita las filas a las que caben completas en el alto disponible. */
  fitToHeight?: boolean;
  /** Sin planes, no renderiza el bloque en móvil; en escritorio queda el vacío compacto. */
  hideEmptyOnMobile?: boolean;
}) {
  const isDesktop = useMinWidth('(min-width: 1024px)');
  const visiblePlans = plans.filter((plan) => !plan.finishedAt);

  const sortedPlans = [...visiblePlans].sort((a, b) => {
    const overdueA = installmentStatus(a) === 'overdue' ? 0 : 1;
    const overdueB = installmentStatus(b) === 'overdue' ? 0 : 1;
    return (
      overdueA - overdueB ||
      (nextInstallment(a)?.dueDate ?? '9999-12-31').localeCompare(
        nextInstallment(b)?.dueDate ?? '9999-12-31',
      )
    );
  });
  const base = limit ? Math.min(limit, sortedPlans.length) : sortedPlans.length;
  const mobileCap = mobileLimit ? Math.min(mobileLimit, base) : base;
  const cap = isDesktop ? base : mobileCap;
  const listRef = useRef<HTMLDivElement>(null);
  const fitted = useFitCount(listRef, FITTED_ROW_HEIGHT);
  // El panel del resumen muestra tres cuotas por página en escritorio y ajusta
  // su alto a esas tres filas; el resto de usos se adaptan al alto disponible.
  const pageSize = isDesktop
    ? fitToHeight
      ? DASHBOARD_DESKTOP_PAGE_SIZE
      : Math.max(fitted, 1)
    : MOBILE_PAGE_SIZE;
  const listedPlans = sortedPlans.slice(0, cap);
  const pages: InstallmentPlan[][] = [];
  for (let offset = 0; offset < listedPlans.length; offset += pageSize) {
    pages.push(listedPlans.slice(offset, offset + pageSize));
  }
  const { index, goTo, onScroll, onKeyDown } = useCarousel(pages.length, listRef);

  if (visiblePlans.length === 0 && !emptyMessage) return null;

  const activePlans = visiblePlans.filter((plan) => nextInstallment(plan)).length;
  const empty = visiblePlans.length === 0;
  const hiddenOnMobile = empty && hideEmptyOnMobile;
  const truncated = activePlans > listedPlans.length;

  return (
    <section
      aria-labelledby="proximas-cuotas"
      className={cn('h-full w-full', hiddenOnMobile && 'hidden lg:block')}
    >
      <Card padding="none" className="flex h-full flex-col py-6" data-panel="installments">
        <div className="px-6">
          <SectionHeader
            id="proximas-cuotas"
            title="Próximas cuotas"
            action={
              empty ? undefined : (
                <div className="flex flex-wrap items-center justify-end gap-3">
                  <span className="hidden text-ui-11 text-text-secondary sm:inline">
                    {truncated
                      ? `${listedPlans.length} de ${activePlans} planes activos`
                      : activePlans === 1
                        ? '1 plan activo'
                        : `${activePlans} planes activos`}
                  </span>
                  {action}
                </div>
              )
            }
          />
        </div>
        {empty ? (
          <div className="flex flex-1 flex-col items-start justify-center gap-2 px-6">
            <p className="text-ui-11 text-text-secondary">{emptyMessage}</p>
            {action}
          </div>
        ) : (
          <div className={cn('flex flex-col pt-4', fitToHeight && 'min-h-0 flex-1')}>
            <div
              ref={listRef}
              role="group"
              aria-label="Próximas cuotas en carrusel"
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
                  className="flex w-full shrink-0 snap-start flex-col gap-2 lg:gap-0"
                >
                  {page.map((plan) => {
                    const progress = installmentProgress(plan);
                    const status = installmentStatus(plan);
                    const next = nextInstallment(plan);
                    return (
                      <Link
                        key={plan.id}
                        href={`/cuotas/${plan.id}`}
                        data-installment-plan={plan.id}
                        aria-label={`Ver detalle de ${plan.concept}`}
                        className={cn(
                          'mx-3 flex flex-col gap-2.5 rounded-lg px-3 py-3 transition-colors duration-fast hover:bg-surface-sunken focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring',
                          'lg:shrink lg:overflow-hidden',
                          fitToHeight && isDesktop && 'lg:h-[92px] lg:gap-1.5 lg:py-2',
                        )}
                      >
                        <ProgressInstallments
                          paid={progress.paid}
                          total={progress.total}
                          label={plan.concept}
                          status={status}
                          percent={progress.percent}
                          remainingLabel={
                            next
                              ? `Quedan ${progress.total - progress.paid} cuotas · ${formatMinor(progress.remainingAmountMinor, plan.currency)}`
                              : 'Completado'
                          }
                          showStatus
                        />
                        <p className="text-ui-10 text-text-secondary">
                          {next
                            ? `Próxima: ${formatMinor(next.amountMinor, plan.currency)} · ${formatShortDate(next.dueDate)}`
                            : 'Todas las cuotas registradas'}
                        </p>
                      </Link>
                    );
                  })}
                </div>
              ))}
            </div>
            <CarouselDots
              count={pages.length}
              index={index}
              onSelect={goTo}
              label="Planes de cuotas"
              className="mt-2"
            />
          </div>
        )}
      </Card>
    </section>
  );
}
