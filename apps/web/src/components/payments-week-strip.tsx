'use client';

import { useEffect, useRef } from 'react';
import { addDays, format, parseISO, startOfWeek } from 'date-fns';
import { es } from 'date-fns/locale';
import { cn, toBusinessKey, type CalendarDayBadge } from '@akari/ui';

const WEEKDAY_LABELS = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];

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
  const weekStart = startOfWeek(parseISO(date), { weekStartsOn: 1 });
  const weekStartKey = toBusinessKey(weekStart);
  const previousWeek = useRef(weekStartKey);
  const direction =
    weekStartKey === previousWeek.current
      ? null
      : weekStartKey > previousWeek.current
        ? 'next'
        : 'prev';

  useEffect(() => {
    previousWeek.current = weekStartKey;
  }, [weekStartKey]);

  const days = Array.from({ length: 7 }, (_, index) => addDays(weekStart, index));
  const activeIndex = Math.max(
    0,
    days.findIndex((day) => toBusinessKey(day) === date),
  );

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
          {days.map((day, index) => {
            const key = toBusinessKey(day);
            const active = key === date;
            const isToday = key === todayKey;
            const badge = badges[key];
            const selectable = Boolean(badge && onSelectDate);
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
                  {WEEKDAY_LABELS[index]}
                </span>
                <span
                  className={cn(
                    'text-ui-14-strong leading-none transition-colors duration-fast',
                    active
                      ? 'text-accent-ink'
                      : badge
                        ? 'text-text-primary'
                        : 'text-text-tertiary',
                  )}
                >
                  {day.getDate()}
                </span>
                {badge ? (
                  <span
                    aria-hidden="true"
                    className={cn(
                      'absolute bottom-1 h-1 w-1 rounded-full',
                      badgeDotClass[badge.tone ?? 'positive'],
                    )}
                  />
                ) : null}
              </>
            );
            const label = `${format(day, "EEEE d 'de' MMMM", { locale: es })}${
              active ? ', día visible' : ''
            }${isToday ? ', hoy' : ''}${badge ? `, ${badge.ariaLabel ?? badge.label}` : ''}`;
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
