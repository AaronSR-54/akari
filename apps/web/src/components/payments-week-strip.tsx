'use client';

import type { CalendarDayBadge } from '@akari/ui';
import { cn } from '@akari/ui';
import { usePaymentsWeekStrip } from '../hooks/layout/use-payments-week-strip';

const badgeDotClass: Record<NonNullable<CalendarDayBadge['tone']>, string> = {
  positive: 'bg-status-positive',
  danger: 'bg-status-danger',
  accent: 'bg-accent-default',
};

/**
 * Carril semanal de solo lectura para la cabecera compacta de pagos. Muestra la
 * semana del día visible en el scroll, desliza el resaltado negro entre días y
 * pinta el punto de estado de los días con pagos con los colores del calendario.
 */
export function PaymentsWeekStrip({
  date,
  todayKey,
  badges,
  onSelectDate,
}: {
  /** Día visible en el listado, en formato `YYYY-MM-DD`. */
  date: string;
  todayKey: string;
  /** Marcadores por día del calendario de pagos, para el punto de estado. */
  badges: Record<string, CalendarDayBadge>;
  /** Salta al primer pago del día; solo se ofrece en días con pagos. */
  onSelectDate?: (date: string) => void;
}) {
  const { weekStartKey, activeIndex, days, direction } = usePaymentsWeekStrip({
    date,
    todayKey,
    badges,
  });

  return (
    <div data-payments-week-strip className="rounded-xl bg-surface-sunken p-1">
      <div className="relative">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 rounded-lg bg-accent-default transition-transform duration-slow ease-out motion-reduce:transition-none"
          style={{
            width: 'calc((100% - var(--space-6)) / 7)',
            transform: `translateX(calc(${activeIndex} * (100% + var(--space-1))))`,
          }}
        />
        <ol
          key={weekStartKey}
          aria-label="Semana visible"
          className={cn(
            'relative grid grid-cols-7 gap-1',
            direction === 'next' && 'week-strip-next',
            direction === 'prev' && 'week-strip-prev',
          )}
        >
          {days.map((day) => {
            const { key, weekdayLabel, dayNumber, active, isToday, hasBadge, label } = day;
            const selectable = Boolean(hasBadge && onSelectDate);
            const cellClass = cn(
              'relative flex h-11 w-full flex-col items-center justify-center gap-0.5 rounded-lg',
              !active && isToday && 'ring-1 ring-border-strong',
              selectable &&
                !active &&
                'transition-colors duration-fast hover:bg-surface-default focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring',
              selectable && 'cursor-pointer',
            );
            const content = (
              <>
                <span
                  className={cn(
                    'text-ui-9 transition-colors duration-fast',
                    active ? 'text-accent-ink' : 'text-text-tertiary',
                  )}
                >
                  {weekdayLabel}
                </span>
                <span
                  className={cn(
                    'text-ui-14-strong leading-none transition-colors duration-fast',
                    active
                      ? 'text-accent-ink'
                      : hasBadge
                        ? 'text-text-primary'
                        : 'text-text-tertiary',
                  )}
                >
                  {dayNumber}
                </span>
                {hasBadge ? (
                  <span
                    aria-hidden="true"
                    className={cn(
                      'absolute bottom-1 h-1 w-1 rounded-full',
                      badgeDotClass[badges[key]?.tone ?? 'positive'],
                    )}
                  />
                ) : null}
              </>
            );
            return (
              <li key={key} className="min-w-0">
                {selectable ? (
                  <button
                    type="button"
                    data-week-day={key}
                    aria-current={active ? 'date' : undefined}
                    aria-label={`Ir a ${label}`}
                    onClick={() => onSelectDate?.(key)}
                    className={cellClass}
                  >
                    {content}
                  </button>
                ) : (
                  <div
                    data-week-day={key}
                    aria-current={active ? 'date' : undefined}
                    aria-label={label}
                    className={cellClass}
                  >
                    {content}
                  </div>
                )}
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}
