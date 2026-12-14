'use client';

import { useEffect, useId, useMemo, useRef, useState, type HTMLAttributes, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import { Button, IconButton } from './buttons.js';
import { cn } from './cn.js';
import {
  addDays,
  addMonths,
  formatBusinessDate,
  monthLabel,
  parseBusinessDate,
  startOfMonthGrid,
  toBusinessKey,
  todayBusinessKey,
  type BusinessDateRange,
} from './dates.js';
import { IconChevronLeft } from './icons.js';

const WEEKDAYS = [
  { short: 'L', long: 'lunes' },
  { short: 'M', long: 'martes' },
  { short: 'X', long: 'miércoles' },
  { short: 'J', long: 'jueves' },
  { short: 'V', long: 'viernes' },
  { short: 'S', long: 'sábado' },
  { short: 'D', long: 'domingo' },
];

const MONTHS = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
];

const YEARS_PER_PAGE = 12;
const DECADE = 10;

function decadeStart(year: number): number {
  return Math.floor(year / DECADE) * DECADE - 1;
}

type CalendarView = 'days' | 'months' | 'years';

export type CalendarDayBadgeDetail = {
  id: string;
  label: string;
  value: string;
};

export type CalendarDayBadge = {
  label: string;
  /** Texto exacto para lectores de pantalla; si falta se usa `label`. */
  ariaLabel?: string;
  /** Fondo del día: verde para pagos hechos, rojo para vencidos y acento para pendientes. */
  tone?: 'positive' | 'danger' | 'accent';
  /** Resumen que se muestra al pasar el ratón o al enfocar el día. */
  details?: CalendarDayBadgeDetail[];
};

const badgeSurface: Record<NonNullable<CalendarDayBadge['tone']>, string> = {
  positive: 'bg-status-positive-soft',
  danger: 'bg-status-danger-soft',
  accent: 'bg-accent-soft',
};

const badgeBorder: Record<NonNullable<CalendarDayBadge['tone']>, string> = {
  positive: 'border border-status-positive',
  danger: 'border border-status-danger',
  accent: 'border border-accent-default',
};

const badgeText: Record<NonNullable<CalendarDayBadge['tone']>, string> = {
  positive: 'text-status-positive-text',
  danger: 'text-status-danger-text',
  accent: 'text-accent-strong',
};

export type CalendarProps = {
  value?: string;
  onSelect?: (value: string) => void;
  onCancel?: () => void;
  labelledBy?: string;
  range?: BusinessDateRange;
  onRangeChange?: (range: BusinessDateRange) => void;
  showToday?: boolean;
  /** Mes visible en formato `YYYY-MM`; si se pasa, el padre controla la navegación. */
  month?: string;
  /** Se llama al cambiar de mes desde las flechas o el selector de meses. */
  onMonthChange?: (month: string) => void;
  /** Mes mínimo navegable en `YYYY-MM`; las flechas anteriores se desactivan. */
  minMonth?: string;
  /** Marcadores compactos por día, por ejemplo el importe de un pago. */
  dayBadges?: Record<string, CalendarDayBadge>;
  /** Reduce celdas y cabecera para widgets y paneles estrechos. */
  compact?: boolean;
  /** Estira el calendario al alto disponible del contenedor. */
  fill?: boolean;
};

/** Superficie hundida común para calendarios embebidos en páginas. */
export type CalendarPanelProps = HTMLAttributes<HTMLDivElement>;

export function CalendarPanel({ className, ...props }: CalendarPanelProps) {
  return (
    <div
      className={cn(
        'flex flex-col gap-2.5 rounded-xl bg-surface-sunken p-4',
        className,
      )}
      {...props}
    />
  );
}

function clampToMonth(source: Date, year: number, monthIndex: number): Date {
  const lastDay = new Date(year, monthIndex + 1, 0).getDate();
  return new Date(year, monthIndex, Math.min(source.getDate(), lastDay));
}

export function Calendar({
  value,
  onSelect,
  onCancel,
  labelledBy,
  range,
  onRangeChange,
  showToday = true,
  month: controlledMonth,
  onMonthChange,
  minMonth,
  dayBadges,
  compact = false,
  fill = false,
}: CalendarProps) {
  const monthLabelId = useId();
  const tooltipIdPrefix = useId();
  const todayKey = todayBusinessKey();
  const today = parseBusinessDate(todayKey);
  const rangeMode = Boolean(onRangeChange);
  const rangeStart = range?.start;
  const rangeEnd = range?.end;
  const focusKey = value ?? rangeStart ?? rangeEnd ?? todayKey;
  const selectedDate = !rangeMode && value ? parseBusinessDate(value) : null;
  const selectedMonth = selectedDate?.getMonth();
  const selectedYear = selectedDate?.getFullYear();
  const rangeWeekSpan = (() => {
    if (!rangeStart || !rangeEnd) return 0;
    const start = parseBusinessDate(rangeStart);
    const end = parseBusinessDate(rangeEnd);
    const startMonday = addDays(start, -((start.getDay() + 6) % 7));
    const endMonday = addDays(end, -((end.getDay() + 6) % 7));
    return Math.round((endMonday.getTime() - startMonday.getTime()) / 604_800_000) + 1;
  })();
  const continuousWeeks = rangeWeekSpan > 2;
  const [view, setView] = useState<CalendarView>('days');
  const [activeKey, setActiveKey] = useState(focusKey);
  const [innerMonth, setInnerMonth] = useState(() => {
    const base = parseBusinessDate(focusKey);
    return new Date(base.getFullYear(), base.getMonth(), 1);
  });
  const month = useMemo(
    () =>
      controlledMonth
        ? (() => {
            const base = parseBusinessDate(`${controlledMonth}-01`);
            return new Date(base.getFullYear(), base.getMonth(), 1);
          })()
        : innerMonth,
    [controlledMonth, innerMonth],
  );
  const setMonth = (next: Date) => {
    if (controlledMonth) {
      onMonthChange?.(toBusinessKey(next).slice(0, 7));
      return;
    }
    setInnerMonth(next);
  };
  const [yearStart, setYearStart] = useState(() => decadeStart(parseBusinessDate(focusKey).getFullYear()));
  const cellRefs = useRef(new Map<string, HTMLButtonElement>());
  const monthRefs = useRef(new Map<number, HTMLButtonElement>());
  const yearRefs = useRef(new Map<number, HTMLButtonElement>());

  const activeDate = parseBusinessDate(activeKey);
  const days = startOfMonthGrid(month);
  const gridLabel = labelledBy ?? monthLabelId;
  // En modo compacto solo se pintan las semanas que usa el mes; el calendario
  // completo conserva siempre seis filas para no cambiar de alto al navegar.
  const weekRows = compact
    ? Math.ceil(
        (((month.getDay() + 6) % 7) +
          new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate()) /
          7,
      )
    : 6;

  useEffect(() => {
    if (view !== 'days') return;
    cellRefs.current.get(activeKey)?.focus();
  }, [activeKey, view, month]);

  useEffect(() => {
    if (view === 'months') {
      const target =
        selectedYear === month.getFullYear() && selectedMonth !== undefined
          ? selectedMonth
          : month.getMonth();
      monthRefs.current.get(target)?.focus();
    } else if (view === 'years') {
      yearRefs.current.get(month.getFullYear())?.focus();
    }
  }, [view, month, selectedMonth, selectedYear]);

  const showMonth = (year: number, monthIndex: number) => {
    if (minMonth && toBusinessKey(new Date(year, monthIndex, 1)).slice(0, 7) < minMonth) return;
    setMonth(new Date(year, monthIndex, 1));
    setActiveKey(toBusinessKey(clampToMonth(activeDate, year, monthIndex)));
  };

  const changeMonth = (delta: number) => {
    if (delta < 0 && minMonth && toBusinessKey(month).slice(0, 7) <= minMonth) return;
    const nextMonth = addMonths(month, delta);
    setActiveKey(toBusinessKey(clampToMonth(activeDate, nextMonth.getFullYear(), nextMonth.getMonth())));
    setMonth(new Date(nextMonth.getFullYear(), nextMonth.getMonth(), 1));
  };

  const shift = (delta: number) => {
    if (view === 'days') changeMonth(delta);
    else if (view === 'months') showMonth(month.getFullYear() + delta, month.getMonth());
    else setYearStart(yearStart + delta * DECADE);
  };

  const cycleView = () => {
    if (view === 'days') {
      setView('months');
      return;
    }
    if (view === 'months') {
      setYearStart(decadeStart(month.getFullYear()));
      setView('years');
      return;
    }
    setView('days');
  };

  const selectDay = (key: string) => {
    setActiveKey(key);
    if (onRangeChange) {
      if (!rangeStart || rangeEnd) {
        onRangeChange({ start: key });
      } else if (key < rangeStart) {
        onRangeChange({ start: key, end: rangeStart });
      } else {
        onRangeChange({ start: rangeStart, end: key });
      }
      return;
    }
    onSelect?.(key);
  };

  const selectMonth = (index: number) => {
    showMonth(month.getFullYear(), index);
    setView('days');
  };

  const selectYear = (year: number) => {
    showMonth(year, month.getMonth());
    setView('months');
  };

  const selectToday = () => {
    setActiveKey(todayKey);
    setMonth(new Date(today.getFullYear(), today.getMonth(), 1));
    setView('days');
    if (onRangeChange) {
      onRangeChange({ start: todayKey, end: todayKey });
      return;
    }
    onSelect?.(todayKey);
  };

  const handleKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      onCancel?.();
      return;
    }
    const target = event.target as HTMLElement | null;
    if (!target?.dataset.day) return;

    const offset = (activeDate.getDay() + 6) % 7;
    let next: Date | null = null;
    switch (event.key) {
      case 'ArrowLeft':
        next = addDays(activeDate, -1);
        break;
      case 'ArrowRight':
        next = addDays(activeDate, 1);
        break;
      case 'ArrowUp':
        next = addDays(activeDate, -7);
        break;
      case 'ArrowDown':
        next = addDays(activeDate, 7);
        break;
      case 'Home':
        next = addDays(activeDate, -offset);
        break;
      case 'End':
        next = addDays(activeDate, 6 - offset);
        break;
      case 'PageUp':
        if (minMonth && toBusinessKey(month).slice(0, 7) <= minMonth) return;
        next = addMonths(activeDate, -1);
        break;
      case 'PageDown':
        next = addMonths(activeDate, 1);
        break;
      default:
        return;
    }
    event.preventDefault();
    setActiveKey(toBusinessKey(next));
    if (next.getMonth() !== month.getMonth() || next.getFullYear() !== month.getFullYear()) {
      setMonth(new Date(next.getFullYear(), next.getMonth(), 1));
    }
  };

  const headerLabel =
    view === 'days'
      ? monthLabel(month)
      : view === 'months'
        ? String(month.getFullYear())
        : `${yearStart}–${yearStart + YEARS_PER_PAGE - 1}`;
  const headerAction =
    view === 'days'
      ? `Elegir mes y año de ${monthLabel(month)}`
      : view === 'months'
        ? `Elegir año de ${month.getFullYear()}`
        : 'Volver a la rejilla de días';
  const previousLabel =
    view === 'years' ? 'Década anterior' : view === 'months' ? 'Año anterior' : 'Mes anterior';
  const nextLabel =
    view === 'years' ? 'Década siguiente' : view === 'months' ? 'Año siguiente' : 'Mes siguiente';
  const previousDisabled = Boolean(
    view === 'days' && minMonth && toBusinessKey(month).slice(0, 7) <= minMonth,
  );

  return (
    <div
      className={cn('flex w-full flex-col', compact ? 'gap-2' : 'gap-3', fill && 'h-full')}
      onKeyDown={handleKeyDown}
    >
      <div className="flex items-center justify-between gap-2">
        <IconButton
          size={compact ? 'sm' : 'lg'}
          icon={<IconChevronLeft size={16} />}
          aria-label={previousLabel}
          disabled={previousDisabled}
          onClick={() => shift(-1)}
        />
        <button
          type="button"
          onClick={cycleView}
          aria-label={headerAction}
          className={cn(
            'rounded-md px-2 py-1 text-text-primary transition-colors duration-fast hover:bg-surface-sunken focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring',
            compact ? 'text-ui-12-strong' : 'text-ui-13-strong',
          )}
        >
          <span id={monthLabelId} aria-live="polite">
            {headerLabel}
          </span>
        </button>
        <IconButton
          size={compact ? 'sm' : 'lg'}
          icon={<IconChevronLeft size={16} className="rotate-180" />}
          aria-label={nextLabel}
          onClick={() => shift(1)}
        />
      </div>

      <div data-testid="calendar-body" className="flex min-h-0 flex-1 flex-col justify-center">
      {view === 'days' ? (
        <div
          role="grid"
          aria-labelledby={gridLabel}
          className={cn('flex flex-col', compact ? 'gap-0.5' : 'gap-1', fill && 'flex-1')}
        >
          <div role="row" className="grid grid-cols-7">
            {WEEKDAYS.map((weekday) => (
              <div
                key={weekday.long}
                role="columnheader"
                aria-label={weekday.long}
                className={cn(
                  'flex items-center justify-center text-ui-10 text-text-tertiary',
                  compact ? 'h-5' : 'h-6',
                )}
              >
                {weekday.short}
              </div>
            ))}
          </div>
          {Array.from({ length: weekRows }, (_, row) => (
            <div
              key={row}
              role="row"
              className={cn('grid grid-cols-7', compact ? 'gap-0.5' : 'gap-1', fill && 'flex-1')}
            >
              {days.slice(row * 7, row * 7 + 7).map((day, column) => {
                const key = toBusinessKey(day);
                const outside = day.getMonth() !== month.getMonth();
                const selected = rangeMode
                  ? key === rangeStart || key === rangeEnd
                  : key === value;
                const inRange = Boolean(
                  rangeMode &&
                    rangeStart &&
                    rangeEnd &&
                    key > rangeStart &&
                    key < rangeEnd,
                );
                const dayInRange = Boolean(
                  rangeMode &&
                    rangeStart &&
                    key >= rangeStart &&
                    (rangeEnd ? key <= rangeEnd : key === rangeStart),
                );
                const singleRangeDay = Boolean(
                  rangeMode && rangeStart && !rangeEnd && key === rangeStart,
                );
                const continuesBefore = Boolean(
                  continuousWeeks && rangeStart && key > rangeStart,
                );
                const continuesAfter = Boolean(continuousWeeks && rangeEnd && key < rangeEnd);
                const roundLeft = Boolean(
                  dayInRange &&
                    (singleRangeDay ||
                      key === rangeStart ||
                      (day.getDay() === 1 && !continuesBefore)),
                );
                const roundRight = Boolean(
                  dayInRange &&
                    (singleRangeDay ||
                      key === rangeEnd ||
                      (day.getDay() === 0 && !continuesAfter)),
                );
                const isActive = key === activeKey;
                const isToday = key === todayKey;
                const badge = dayBadges?.[key];
                const badgeTone = badge?.tone ?? 'positive';
                const longBadge = (badge?.label.length ?? 0) > 6;
                return (
                  <div
                    key={key}
                    role="gridcell"
                    aria-selected={selected}
                    data-in-range={inRange ? true : undefined}
                    data-range-start={rangeMode && key === rangeStart ? true : undefined}
                    data-range-end={rangeMode && key === rangeEnd ? true : undefined}
                    className={cn(
                      'group relative flex items-center justify-center',
                      badge && 'px-0.5',
                    )}
                  >
                    <button
                      type="button"
                      ref={(element) => {
                        if (element) cellRefs.current.set(key, element);
                        else cellRefs.current.delete(key);
                      }}
                      data-day={key}
                      data-autofocus={isActive ? true : undefined}
                      tabIndex={isActive ? 0 : -1}
                      aria-label={
                        badge
                          ? `${formatBusinessDate(key)}, ${badge.ariaLabel ?? badge.label}`
                          : formatBusinessDate(key)
                      }
                      aria-describedby={
                        badge?.details?.length ? `${tooltipIdPrefix}-${key}` : undefined
                      }
                      aria-current={isToday ? 'date' : undefined}
                      onClick={() => selectDay(key)}
                      className={cn(
                        'flex w-full items-center justify-center transition-colors duration-fast motion-reduce:transition-none',
                        fill ? 'h-full min-h-8 text-ui-11' : 'aspect-square text-ui-12',
                        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring',
                        rangeMode && dayInRange
                          ? cn(
                              'rounded-none',
                              roundLeft && 'rounded-l-lg',
                              roundRight && 'rounded-r-lg',
                            )
                          : 'rounded-lg',
                        outside && !selected && !dayInRange && !badge && 'text-text-tertiary',
                        inRange && 'bg-accent-soft text-accent-strong',
                        !selected && !dayInRange && !badge && 'hover:bg-surface-sunken',
                        !badge && !outside && !selected && !dayInRange && 'text-text-primary',
                        badge && cn(badgeSurface[badgeTone], badgeText[badgeTone]),
                        badge && badgeBorder[badgeTone],
                        !selected && !dayInRange && (badge ? 'hover:brightness-95' : ''),
                        selected && !badge && 'bg-accent-default text-accent-ink hover:brightness-95',
                        selected && badge && 'ring-2 ring-accent-default',
                        isToday && !selected && !dayInRange && !badge && 'ring-1 ring-border-strong',
                        isToday && badge && !selected && 'ring-1 ring-border-strong',
                      )}
                    >
                      <span className="flex h-full flex-col items-center justify-center leading-none">
                        <span>{day.getDate()}</span>
                        {badge ? (
                          <span
                            className={cn(
                              'mt-0.5 max-w-full truncate px-0.5 tabular-nums',
                              longBadge ? 'text-ui-8 tracking-tight' : 'text-ui-9',
                              badgeText[badgeTone],
                            )}
                          >
                            {badge.label}
                          </span>
                        ) : null}
                      </span>
                    </button>
                    {badge?.details?.length ? (
                      <span
                        id={`${tooltipIdPrefix}-${key}`}
                        role="tooltip"
                        className={cn(
                          'pointer-events-none absolute z-30 flex min-w-36 max-w-52 flex-col gap-0.5 rounded-lg bg-surface-default px-2.5 py-2 text-left opacity-0 shadow-sm ring-1 ring-border-subtle transition-opacity duration-fast motion-reduce:transition-none group-hover:opacity-100',
                          row === 0 ? 'top-full mt-1' : 'bottom-full mb-1',
                          column === 0
                            ? 'left-0'
                            : column === 6
                              ? 'right-0'
                              : 'left-1/2 -translate-x-1/2',
                        )}
                      >
                        <span className="text-ui-10-strong text-text-primary">
                          {formatBusinessDate(key)}
                        </span>
                        {badge.details.map((detail) => (
                          <span
                            key={detail.id}
                            className="flex items-baseline justify-between gap-3 text-ui-9"
                          >
                            <span className="min-w-0 truncate text-text-secondary">
                              {detail.label}
                            </span>
                            <span className="shrink-0 font-tabular text-text-primary">
                              {detail.value}
                            </span>
                          </span>
                        ))}
                      </span>
                    ) : null}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      ) : null}

      {view === 'months' ? (
        <div role="grid" aria-labelledby={gridLabel} className="flex flex-1 flex-col justify-evenly gap-3">
          {Array.from({ length: 4 }, (_, row) => (
            <div key={row} role="row" className="grid grid-cols-3 gap-3">
              {MONTHS.slice(row * 3, row * 3 + 3).map((name, index) => {
                const monthIndex = row * 3 + index;
                const selected =
                  selectedYear === month.getFullYear() && selectedMonth === monthIndex;
                const isCurrent =
                  today.getFullYear() === month.getFullYear() && today.getMonth() === monthIndex;
                return (
                  <div key={name} role="gridcell" aria-selected={selected} className="flex">
                    <button
                      type="button"
                      ref={(element) => {
                        if (element) monthRefs.current.set(monthIndex, element);
                        else monthRefs.current.delete(monthIndex);
                      }}
                      data-month={monthIndex}
                      aria-label={`${name} de ${month.getFullYear()}`}
                      aria-current={isCurrent ? 'true' : undefined}
                      onClick={() => selectMonth(monthIndex)}
                      className={cn(
                        compact ? 'h-9' : 'h-11',
                        'w-full rounded-lg text-ui-12 transition-colors duration-fast motion-reduce:transition-none',
                        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring',
                        selected
                          ? 'bg-accent-default text-accent-ink hover:brightness-95'
                          : 'text-text-primary hover:bg-surface-sunken',
                        isCurrent && !selected && 'ring-1 ring-border-strong',
                      )}
                    >
                      {name}
                    </button>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      ) : null}

      {view === 'years' ? (
        <div role="grid" aria-labelledby={gridLabel} className="flex flex-1 flex-col justify-evenly gap-3">
          {Array.from({ length: 4 }, (_, row) => (
            <div key={row} role="row" className="grid grid-cols-3 gap-3">
              {Array.from({ length: 3 }, (_, column) => {
                const year = yearStart + row * 3 + column;
                const selected = selectedYear === year;
                const isCurrent = today.getFullYear() === year;
                return (
                  <div key={year} role="gridcell" aria-selected={selected} className="flex">
                    <button
                      type="button"
                      ref={(element) => {
                        if (element) yearRefs.current.set(year, element);
                        else yearRefs.current.delete(year);
                      }}
                      data-year={year}
                      aria-label={String(year)}
                      aria-current={isCurrent ? 'true' : undefined}
                      onClick={() => selectYear(year)}
                      className={cn(
                        compact ? 'h-9' : 'h-11',
                        'w-full rounded-lg text-ui-12 transition-colors duration-fast motion-reduce:transition-none',
                        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring',
                        selected
                          ? 'bg-accent-default text-accent-ink hover:brightness-95'
                          : 'text-text-primary hover:bg-surface-sunken',
                        isCurrent && !selected && 'ring-1 ring-border-strong',
                      )}
                    >
                      {year}
                    </button>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      ) : null}
      </div>
      {showToday ? (
        <Button variant="tertiary" className="w-full" onClick={selectToday}>
          Hoy
        </Button>
      ) : null}
    </div>
  );
}
export type MonthDayPickerProps = {
  /** Día del mes seleccionado (1-31) o null/undefined si no hay ninguno. */
  value?: number | null;
  onSelect: (day: number) => void;
  label?: string;
};

/**
 * Rejilla tipo calendario para elegir solo el día del mes (1-31), sin mes ni año.
 * Alinea el día 1 con el día de la semana que ocupa en el mes actual para que
 * se lea como un calendario real. Reutiliza los estilos y la navegación por
 * teclado del calendario completo.
 */
export function MonthDayPicker({ value, onSelect, label = 'Día del mes' }: MonthDayPickerProps) {
  const today = todayBusinessKey();
  const todayDate = parseBusinessDate(today);
  const todayDay = todayDate.getDate();
  // getDay() usa domingo=0; lo pasamos a lunes=0 para la cabecera L M X J V S D.
  const leadingBlanks =
    (new Date(todayDate.getFullYear(), todayDate.getMonth(), 1).getDay() + 6) % 7;
  const [active, setActive] = useState(value ?? todayDay);
  const refs = useRef(new Map<number, HTMLButtonElement>());

  useEffect(() => {
    if (value) setActive(value);
  }, [value]);

  const move = (event: ReactKeyboardEvent<HTMLDivElement>, day: number) => {
    let next: number | null = null;
    switch (event.key) {
      case 'ArrowLeft':
        next = day - 1;
        break;
      case 'ArrowRight':
        next = day + 1;
        break;
      case 'ArrowUp':
        next = day - 7;
        break;
      case 'ArrowDown':
        next = day + 7;
        break;
      case 'Home':
        next = 1;
        break;
      case 'End':
        next = 31;
        break;
      default:
        return;
    }
    event.preventDefault();
    const target = Math.min(31, Math.max(1, next));
    setActive(target);
    refs.current.get(target)?.focus();
  };

  const rows = Array.from({ length: Math.ceil((leadingBlanks + 31) / 7) }, (_, row) =>
    Array.from({ length: 7 }, (_, column) => row * 7 + column + 1 - leadingBlanks),
  );

  return (
    <div
      role="grid"
      aria-label={label}
      className="rounded-xl border border-border-subtle bg-surface-default p-3"
      onKeyDown={(event) => {
        const target = event.target as HTMLElement | null;
        const day = Number(target?.dataset.monthDay ?? '');
        if (Number.isInteger(day) && day >= 1 && day <= 31) move(event, day);
      }}
    >
      <div role="row" className="grid grid-cols-7">
        {WEEKDAYS.map((weekday) => (
          <div
            key={weekday.long}
            role="columnheader"
            aria-label={weekday.long}
            className="flex h-8 items-center justify-center text-ui-10 text-text-tertiary"
          >
            {weekday.short}
          </div>
        ))}
      </div>
      {rows.map((row, rowIndex) => (
        <div key={rowIndex} role="row" className="grid grid-cols-7">
          {row.map((day, columnIndex) => {
            if (day < 1 || day > 31) {
              return <div key={`empty-${columnIndex}`} role="gridcell" aria-hidden="true" />;
            }
            const selected = value === day;
            const isToday = day === todayDay;
            return (
              <div
                key={day}
                role="gridcell"
                aria-selected={selected}
                className="flex items-center justify-center"
              >
                <button
                  type="button"
                  ref={(element) => {
                    if (element) refs.current.set(day, element);
                    else refs.current.delete(day);
                  }}
                  data-month-day={day}
                  tabIndex={active === day ? 0 : -1}
                  aria-label={`Día ${day} de cada mes`}
                  aria-current={isToday ? 'date' : undefined}
                  onClick={() => {
                    setActive(day);
                    onSelect(day);
                  }}
                  className={cn(
                    'flex h-11 w-full min-w-11 items-center justify-center rounded-lg text-ui-12 transition-colors duration-fast motion-reduce:transition-none',
                    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring',
                    !selected && 'text-text-primary hover:bg-surface-sunken',
                    selected && 'bg-accent-default text-accent-ink hover:brightness-95',
                    isToday && !selected && 'ring-1 ring-border-strong',
                  )}
                >
                  {day}
                </button>
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}
